import logging
import requests
from requests.exceptions import RequestException

from app.config import settings
from app.core.exceptions import OllamaClientError

logger = logging.getLogger("repopilot.ai.client")


class OllamaClient:
    """
    Direct REST API client for communicating with local Ollama LLM server.
    """

    def __init__(
        self,
        base_url: str | None = None,
        model: str | None = None,
        timeout: int = 120,
    ):
        self.base_url = (base_url or settings.OLLAMA_URL).rstrip("/")
        self.model = model or settings.OLLAMA_MODEL
        self.timeout = timeout

    def is_healthy(self) -> bool:
        """
        Check if the local Ollama REST API service is online and reachable.
        """
        try:
            response = requests.get(
                f"{self.base_url}/api/tags",
                timeout=5,
            )
            return response.status_code == 200
        except RequestException as err:
            logger.warning(f"Ollama health check failed: {err}")
            return False

    def generate(
        self,
        prompt: str,
        system_prompt: str | None = None,
        temperature: float = 0.2,
    ) -> str:
        """
        Send a structured prompt to Ollama REST API (/api/generate) and return text output.

        :param prompt: User prompt or structured input text.
        :param system_prompt: Optional system instruction prompt.
        :param temperature: LLM generation temperature (default 0.2 for deterministic code analysis).
        :return: Trimmed raw response text from the model.
        :raises OllamaClientError: If request fails, times out, or returns non-200 status code.
        """
        if not self.base_url or not self.model:
            raise OllamaClientError("Ollama base URL or model name is not configured.")

        endpoint = f"{self.base_url}/api/generate"
        payload = {
            "model": self.model,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": temperature,
            },
        }

        if system_prompt:
            payload["system"] = system_prompt

        logger.debug(f"Sending prompt to Ollama model '{self.model}' at {endpoint}")

        try:
            response = requests.post(
                endpoint,
                json=payload,
                timeout=self.timeout,
            )
            response.raise_for_status()
            data = response.json()
            generated_text = data.get("response", "")

            if not isinstance(generated_text, str) or not generated_text.strip():
                raise OllamaClientError(
                    f"Ollama returned empty response for model '{self.model}'."
                )

            return generated_text.strip()

        except RequestException as err:
            error_msg = f"Failed to communicate with Ollama REST API at {self.base_url}: {err}"
            logger.error(error_msg)
            raise OllamaClientError(error_msg) from err
