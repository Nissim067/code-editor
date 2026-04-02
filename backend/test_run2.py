import tempfile
import os
import subprocess

fd, path = tempfile.mkstemp(suffix='.py')
f = os.fdopen(fd, 'w', encoding='utf-8')
f.write('print("Hello")')
f.close()

print('Path:', path)
result = subprocess.run(['py', path], capture_output=True, text=True)
print('Result:', repr(result.stdout), result.returncode)
os.remove(path)
