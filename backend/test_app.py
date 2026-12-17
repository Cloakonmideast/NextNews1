import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import Mock, patch

from app import app, trending_cache
from storage import database


class NewsWorkflowTest(unittest.TestCase):
    def setUp(self):
        folder = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.dict(app.config, DATABASE=str(Path(folder) / "test.sqlite3"), TESTING=True))
        self.first = app.test_client()
        self.second = app.test_client()
        trending_cache.clear()
        self.addCleanup(trending_cache.clear)
        self.enterContext(patch("app.load_article", return_value={
            "headline": "Council votes", "body": "The council voted on the proposal.", "body_is_excerpt": False,
        }))
        self.enterContext(patch("app.GoogleSearch", side_effect=self.provider))
        self.generate = self.enterContext(patch("app.generate_text", side_effect=self.model))

    @staticmethod
    def provider(params):
        topic = params["q"]
        return Mock(get_dict=Mock(return_value={"news_results": [{
            "title": topic, "link": f"https://example.org/{topic}", "source": {"name": "Example"},
        }]}))

    @staticmethod
    def model(prompt, *, json_output=False):
        if json_output:
            article = json.loads(prompt.split("Articles:\n")[1])[0]
            return json.dumps({"summaries": [{"id": 0, "summary": article["headline"]}]})
        return "An answer based on the supplied article."

    def search(self, client, query):
        return client.post("/api/scrape", json={"q": query}).get_json()["search_id"]

    def test_searches_are_isolated_and_summaries_are_reused(self):
        first_search = self.search(self.first, "alpha")
        second_search = self.search(self.second, "beta")
        first = self.first.post("/api/summarize_news", json={"search_id": first_search}).get_json()
        second = self.second.post("/api/summarize_news", json={"search_id": second_search}).get_json()
        self.assertEqual(first["summaries"][0]["summary"], "alpha")
        self.assertEqual(second["summaries"][0]["summary"], "beta")
        self.assertEqual(
            self.first.post("/api/summarize_news", json={"search_id": first_search}).get_json(), first,
        )
        self.assertEqual(self.generate.call_count, 2)
        self.assertEqual(first["summaries"][0]["source"], "Example")
        response = self.first.post("/api/ask_question", json={"search_id": first_search, "question": "What changed?"})
        self.assertEqual(response.status_code, 200)
        self.assertIn('"title": "alpha"', self.generate.call_args.args[0])

    def test_fresh_client_can_open_article_by_stable_id(self):
        item = self.first.get("/api/extract_top_trending_news").get_json()[0]
        article = self.second.get(f"/api/articles/{item['id']}")
        self.assertEqual(article.get_json(), item)

    def test_partial_synthesis_leaves_previous_audio_available(self):
        search_id = self.search(self.first, "alpha")
        self.first.post("/api/summarize_news", json={"search_id": search_id})

        def interrupted():
            yield b"partial"
            raise RuntimeError("Synthetic failure")

        with patch("app.ElevenLabs") as provider:
            synthesize = provider.return_value.text_to_speech.convert
            synthesize.side_effect = [iter([b"complete"]), interrupted()]
            message = self.first.post("/api/generate_voice", json={"search_id": search_id}).get_json()
            cached = self.first.post("/api/generate_voice", json={"search_id": search_id}).get_json()
            self.assertEqual(cached, message)
            failed = self.first.post("/api/generate_voice", json={"search_id": search_id, "speed": 1.1})
            self.assertEqual(failed.status_code, 502)
        response = self.first.get("/api" + message["audio_path"])
        self.assertEqual(response.data, b"complete")
        self.assertTrue(response.headers["Content-Disposition"].startswith("inline"))
        download = self.first.get("/api" + message["audio_path"] + "?download=1")
        self.assertEqual(download.headers["Content-Disposition"], "attachment; filename=news-summary.mp3")
        self.assertEqual(download.data, response.data)
        with app.app_context(), database() as db:
            self.assertEqual(db.execute("SELECT count(*) FROM recordings").fetchone()[0], 1)

    def test_invalid_requests_return_client_errors(self):
        for value in ([], {}, {"q": []}, {"q": " "}, {"q": "news", "language": []}):
            with self.subTest(value=value):
                self.assertEqual(self.first.post("/api/scrape", json=value).status_code, 400)

    def test_validated_contact_submission_is_saved(self):
        self.assertEqual(self.first.post("/api/feedback", json={"email": "wrong"}).status_code, 400)
        response = self.first.post("/api/feedback", json={
            "name": "Test Reader", "email": "reader@example.com", "message": "Test feedback",
        })
        self.assertEqual(response.status_code, 201)
        with app.app_context(), database() as db:
            self.assertEqual(db.execute("SELECT message FROM feedback").fetchone()[0], "Test feedback")


if __name__ == "__main__":
    unittest.main()
