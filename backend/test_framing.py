import json
import unittest
from unittest.mock import Mock, patch

from flask import Flask
from framing import ArticleUnavailable, create_framing_blueprint, extract_article, fetch_article_html
from model import ModelQuotaExceeded


class FramingTest(unittest.TestCase):
    def setUp(self):
        self.generate = Mock()
        app = Flask(__name__)
        app.register_blueprint(create_framing_blueprint(self.generate))
        self.client = app.test_client()
        self.articles = [
            {"title": f"Council headline {index}", "link": f"https://example.com/{index}"}
            for index in range(5)
        ]

    def load_article(self, article):
        if article == self.articles[-1]:
            return None
        return {
            "headline": article["title"],
            "body": "The council caves to pressure.",
            "body_is_excerpt": False,
        }

    def post(self, articles):
        with patch("framing.load_article", side_effect=self.load_article):
            return self.client.post("/analyze_framing", json={"articles": articles})

    def test_batch_preserves_ids_and_caches_successful_reviews(self):
        finding = {
            "type": "loaded_language",
            "explanation": "The verb characterizes the decision as a defeat.",
            "evidence": [{"location": "body", "quote": "caves to pressure"}],
        }
        self.generate.return_value = json.dumps({
            "reviews": [
                {"id": 3, "findings": []},
                {"id": 2, "findings": [{**finding, "evidence": [{"location": "body", "quote": "invented quote"}]}]},
                {"id": 1, "findings": []},
                {"id": 0, "findings": [finding]},
            ],
        })
        reviews = self.post(self.articles).json["reviews"]
        self.assertEqual([review["id"] for review in reviews], list(range(5)))
        self.assertEqual([review["status"] for review in reviews], [
            "reviewed", "reviewed", "unavailable", "reviewed", "insufficient_text",
        ])
        self.assertEqual(reviews[0]["findings"], [finding])
        cached = self.post([self.articles[3], self.articles[0]]).json["reviews"]
        self.assertEqual(cached[1]["findings"], [finding])
        self.generate.assert_called_once()

    def test_quota_error_does_not_retry(self):
        self.generate.side_effect = ModelQuotaExceeded
        reviews = self.post(self.articles[:2]).json["reviews"]
        self.assertEqual([review["status"] for review in reviews], ["rate_limited"] * 2)
        self.generate.assert_called_once()

    def test_oversized_batch_does_not_call_gemini(self):
        self.assertEqual(self.post(self.articles + self.articles[:1]).status_code, 400)
        self.generate.assert_not_called()

    def test_extraction_uses_article_body_and_excludes_navigation(self):
        paragraph = "The city council considered the proposal at a public meeting. " * 8
        html = f"""<main><h1>City council meets</h1><article>
        <div itemprop="articleBody"><nav><p>Subscription menu</p></nav><p>{paragraph}</p></div>
        <p>{"Related coverage. " * 100}</p></article></main>"""
        article = extract_article(html, "Fallback headline")
        self.assertEqual(article["headline"], "City council meets")
        self.assertEqual(article["body"], paragraph.strip())

    def test_private_addresses_are_rejected_before_connecting(self):
        addresses = [(None, None, None, "", ("127.0.0.1", 443))]
        with patch("framing.socket.getaddrinfo", return_value=addresses):
            with patch("framing.urllib3.HTTPSConnectionPool") as pool:
                with self.assertRaises(ArticleUnavailable):
                    fetch_article_html("https://news.example")
                pool.assert_not_called()


if __name__ == "__main__":
    unittest.main()
