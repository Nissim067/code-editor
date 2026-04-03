import subprocess
import tempfile
import os
import logging
from typing import Optional, Dict, Any

logger = logging.getLogger("execution_service")


class ExecutionService:
    TIMEOUT_SECONDS = 10

    @staticmethod
    def run_python_script(code: str, stdin: Optional[str] = "") -> Dict[str, Any]:
        """
        Executes a Python script in a temporary file and returns stdout, stderr, and exit code.
        Security note: Running arbitrary code is dangerous in production!
        """
        if not code or not code.strip():
            return {"stdout": "", "stderr": "No code provided.", "exit_code": 1}

        temp_file_name = None
        try:
            with tempfile.NamedTemporaryFile(suffix=".py", delete=False, mode='w', encoding='utf-8') as f:
                f.write(code)
                temp_file_name = f.name

            logger.info(f"Executing script: {temp_file_name} ({len(code)} chars)")

            result = subprocess.run(
                ["py", temp_file_name],
                input=stdin,
                capture_output=True,
                text=True,
                timeout=ExecutionService.TIMEOUT_SECONDS,
            )

            logger.info(f"Execution complete: exit_code={result.returncode}")

            return {
                "stdout": result.stdout,
                "stderr": result.stderr,
                "exit_code": result.returncode
            }

        except subprocess.TimeoutExpired:
            logger.warning(f"Script timed out after {ExecutionService.TIMEOUT_SECONDS}s")
            return {
                "stdout": "",
                "stderr": f"Execution timed out ({ExecutionService.TIMEOUT_SECONDS}s limit).",
                "exit_code": 1
            }
        except FileNotFoundError:
            logger.error("Python interpreter 'py' not found. Check PATH.")
            return {
                "stdout": "",
                "stderr": "Python interpreter not found. Is Python installed?",
                "exit_code": 1
            }
        except Exception as e:
            logger.error(f"Execution error: {e}", exc_info=True)
            return {
                "stdout": "",
                "stderr": f"Execution error: {str(e)}",
                "exit_code": 1
            }
        finally:
            if temp_file_name and os.path.exists(temp_file_name):
                try:
                    os.remove(temp_file_name)
                except OSError as e:
                    logger.warning(f"Failed to clean up temp file: {e}")
