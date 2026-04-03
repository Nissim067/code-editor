import ollama
import json
import logging
from typing import List, Optional, Generator

logger = logging.getLogger("ai_service")


class AIService:
    @staticmethod
    def _build_message(
        prompt: str,
        images: Optional[List[str]] = None,
        code_context: Optional[str] = None
    ) -> dict:
        """Builds the message dict for the Ollama API."""
        full_prompt = prompt
        if code_context:
            full_prompt = f"Code Context:\n```\n{code_context}\n```\n\nUser Request: {prompt}"

        message = {
            'role': 'user',
            'content': full_prompt,
        }

        if images:
            message['images'] = images

        return message

    @staticmethod
    def get_ai_response(
        prompt: str,
        images: Optional[List[str]] = None,
        model: str = 'codellama',
        code_context: Optional[str] = None
    ) -> str:
        """
        Sends a non-streaming request to the local Ollama instance.
        Used by editor actions (fix, optimize, generate) that need the full response at once.
        """
        message = AIService._build_message(prompt, images, code_context)
        logger.info(f"Non-streaming request to model={model}, prompt_len={len(prompt)}")

        try:
            response = ollama.chat(model=model, messages=[message])
            content = response['message']['content']
            logger.info(f"Response received, length={len(content)}")
            return content
        except ollama.ResponseError as e:
            logger.error(f"Ollama API error: {e}")
            raise RuntimeError(f"AI model error: {e}")
        except ConnectionError:
            logger.error("Cannot connect to Ollama. Is 'ollama serve' running?")
            raise RuntimeError("Cannot connect to Ollama. Make sure 'ollama serve' is running.")
        except Exception as e:
            logger.error(f"Unexpected AI error: {e}", exc_info=True)
            raise RuntimeError(f"AI communication error: {str(e)}")

    @staticmethod
    def stream_ai_response(
        prompt: str,
        images: Optional[List[str]] = None,
        model: str = 'codellama',
        code_context: Optional[str] = None
    ) -> Generator[str, None, None]:
        """
        Streams a response from the local Ollama instance as Server-Sent Events.
        Each yielded string is an SSE-formatted data line containing a JSON chunk.
        """
        message = AIService._build_message(prompt, images, code_context)
        logger.info(f"Streaming request to model={model}, prompt_len={len(prompt)}")

        try:
            stream = ollama.chat(model=model, messages=[message], stream=True)
            token_count = 0
            for chunk in stream:
                token = chunk['message']['content']
                token_count += 1
                data = json.dumps({"token": token})
                yield f"data: {data}\n\n"
            # Signal stream completion
            logger.info(f"Stream complete, tokens={token_count}")
            yield f"data: {json.dumps({'done': True})}\n\n"
        except ollama.ResponseError as e:
            logger.error(f"Ollama stream error: {e}")
            yield f"data: {json.dumps({'error': f'AI model error: {e}'})}\n\n"
        except ConnectionError:
            logger.error("Cannot connect to Ollama during stream")
            yield f"data: {json.dumps({'error': 'Cannot connect to Ollama. Is it running?'})}\n\n"
        except Exception as e:
            logger.error(f"Unexpected stream error: {e}", exc_info=True)
            yield f"data: {json.dumps({'error': str(e)})}\n\n"