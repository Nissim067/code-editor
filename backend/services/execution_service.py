import subprocess
import tempfile
import os
from typing import Optional, Dict, Any

class ExecutionService:
    @staticmethod
    def run_python_script(code: str, stdin: Optional[str] = "") -> Dict[str, Any]:
        """
        Executes a Python script in a temporary file and returns stdout, stderr, and exit code.
        """
        # Security note: Running arbitrary code like this is extremely dangerous in production!
        
        with tempfile.NamedTemporaryFile(suffix=".py", delete=False) as f:
            f.write(code.encode("utf-8"))
            temp_file_name = f.name

        try:
            # Run the temporary Python file with py (Windows default launcher)
            # Adjust to "python" if needed on other platforms
            result = subprocess.run(
                ["py", temp_file_name],
                input=stdin,
                capture_output=True,
                text=True,
                timeout=10,
            )
            
            return {
                "stdout": result.stdout,
                "stderr": result.stderr,
                "exit_code": result.returncode
            }
        except subprocess.TimeoutExpired:
            return {
                "stdout": "", 
                "stderr": "Execution timed out (10s limit).", 
                "exit_code": 1
            }
        except Exception as e:
            return {
                "stdout": "", 
                "stderr": str(e), 
                "exit_code": 1
            }
        finally:
            if os.path.exists(temp_file_name):
                os.remove(temp_file_name)
