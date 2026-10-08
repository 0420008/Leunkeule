#!/usr/bin/env python3
import os
import zipfile
import shutil

def build_zip():
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    public_zip = os.path.join(base_dir, 'public', 'leunkeule-project.zip')
    dist_zip = os.path.join(base_dir, 'dist', 'leunkeule-project.zip')

    exclude_dirs = {'node_modules', '.git', 'dist', '__pycache__', '.vite', '.bolt'}
    exclude_files = {'leunkeule-project.zip', '.DS_Store'}

    print(f"📦 Packaging Leunkeulé project from {base_dir}...")
    
    os.makedirs(os.path.join(base_dir, 'public'), exist_ok=True)
    
    count = 0
    with zipfile.ZipFile(public_zip, 'w', zipfile.ZIP_DEFLATED) as zipf:
        for root, dirs, files in os.walk(base_dir):
            dirs[:] = [d for d in dirs if d not in exclude_dirs]
            for file in files:
                if file in exclude_files or file.endswith('.pyc') or file.endswith('.swp'):
                    continue
                full_path = os.path.join(root, file)
                rel_path = os.path.relpath(full_path, base_dir)
                zipf.write(full_path, rel_path)
                count += 1

    file_size = os.path.getsize(public_zip)
    print(f"✅ Archive created: {public_zip} ({count} files, {file_size / 1024:.1f} KB)")

    if os.path.exists(os.path.join(base_dir, 'dist')):
        shutil.copy2(public_zip, dist_zip)
        print(f"✅ Also copied to: {dist_zip}")

if __name__ == '__main__':
    build_zip()
