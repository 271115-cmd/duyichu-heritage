#!/usr/bin/env python3
"""Upload dist/ to Alibaba Cloud OSS (Hong Kong) — a China-friendly demo host.

Credentials are read from .oss-duyichu.env (which YOU create from the .example
file). They stay on your machine and never appear in the chat. Run with the
project's venv:  .ossvenv/bin/python deploy_oss.py
"""
import os
import sys
import mimetypes
import oss2

ENV_FILE = ".oss-duyichu.env"
ROOT = "dist"


def load_env(path=ENV_FILE):
    if not os.path.exists(path):
        sys.exit(f"✗ Missing {path}. Copy {path}.example → {path} and fill in your keys + bucket.")
    env = {}
    for raw in open(path):
        line = raw.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip().strip('"').strip("'")
    return env


def main():
    e = load_env()
    kid, ksec = e.get("OSS_KEY_ID"), e.get("OSS_KEY_SECRET")
    bucket_name = e.get("OSS_BUCKET")
    endpoint = e.get("OSS_ENDPOINT", "oss-cn-hongkong.aliyuncs.com")
    if not (kid and ksec and bucket_name):
        sys.exit("✗ .oss-duyichu.env needs OSS_KEY_ID, OSS_KEY_SECRET, OSS_BUCKET.")
    if not os.path.isdir(ROOT):
        sys.exit(f"✗ No {ROOT}/ — run `npm run build` (+ the .glb strip) first.")

    mimetypes.add_type("image/webp", ".webp")
    mimetypes.add_type("model/gltf-binary", ".glb")
    mimetypes.add_type("application/wasm", ".wasm")
    mimetypes.add_type("application/manifest+json", ".webmanifest")

    bucket = oss2.Bucket(oss2.Auth(kid, ksec), "https://" + endpoint, bucket_name)

    n = 0
    for dirpath, _, files in os.walk(ROOT):
        for f in files:
            local = os.path.join(dirpath, f)
            key = os.path.relpath(local, ROOT).replace(os.sep, "/")
            ctype = mimetypes.guess_type(local)[0] or "application/octet-stream"
            cache = "public, max-age=0, must-revalidate" if key.endswith(".html") else "public, max-age=86400"
            bucket.put_object_from_file(key, local, headers={"Content-Type": ctype, "Cache-Control": cache})
            n += 1
            if n % 25 == 0:
                print(f"  … {n} files")
    print(f"\n✓ uploaded {n} files to oss://{bucket_name}/")
    print(f"→ URL:  https://{bucket_name}.{endpoint}/")
    print("→ In the OSS console, enable Bucket ▸ Basic Settings ▸ Static Pages:")
    print("     Default homepage = index.html · Default 404 = 404.html · 'Support Subdirectory Homepage' = ON")
    print("   (so /zh/ , /shop.html etc. resolve). If HTML downloads instead of rendering,")
    print("   we'll bind a custom domain — tell me and I'll walk you through it.")


if __name__ == "__main__":
    main()
