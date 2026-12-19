import os
from functools import lru_cache

from google import genai
from google.genai import types
from google.genai.errors import APIError


class ModelQuotaExceeded(Exception):
    pass


class ModelUnavailable(Exception):
    pass


@lru_cache(maxsize=1)
def model_client():
    return genai.Client(
        api_key=os.environ.get("GEMINI_API_KEY"),
        http_options=types.HttpOptions(timeout=45000, retry_options=types.HttpRetryOptions(attempts=1)),
    )


def model_name():
    return os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")


def generate_text(prompt, *, json_output=False):
    try:
        response = model_client().models.generate_content(
            model=model_name(),
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json" if json_output else None,
            ),
        )
    except APIError as error:
        if error.code == 429:
            raise ModelQuotaExceeded from error
        raise ModelUnavailable from error
    except (OSError, ValueError) as error:
        raise ModelUnavailable from error
    if not response.text:
        raise ModelUnavailable("Gemini returned no text")
    return response.text
