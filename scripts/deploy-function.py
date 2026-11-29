#!/usr/bin/env python3
"""نشر دوال Edge عبر Supabase Management API — الأداة المثبّتة في الريبو.

السياق: لا توجد supabase CLI في بيئة التنفيذ، والنشر الحي المُثبَت
(دالة send-push، 2026-11-27) تم عبر نقطة النشر multipart في
Management API. الصيغة البسيطة POST /functions بجسم JSON ترجع
HTTP 500 على الدوال الجديدة — لا تستخدمها للنشر الأول.

Usage:
  deploy-function.py list <project_ref>
  deploy-function.py deploy <project_ref> <slug> [--dir <path>] [--no-verify-jwt] [--dry-run]

المصادقة: توكن الوصول يُقرأ من متغير البيئة SUPABASE_ACCESS_TOKEN
فقط — لا يُمرَّر وسيطًا ولا يُطبع أبدًا. في بيئة Muse يُحقن التوكن
عبر آلية الموصل (custom.supabase)؛ خارجها ضع التوكن في البيئة بنفسك.

--dry-run: يبني جسم الطلب ويطبع شكله (أسماء الأجزاء وأحجامها) بلا إرسال —
للتحقق من البناء قبل أي نشر فعلي.
"""
import json
import os
import sys
import urllib.error
import urllib.request
import uuid

BASE = "https://api.supabase.com"
BOUNDARY = "----nounou-deploy-" + uuid.uuid4().hex


def token() -> str:
    tok = os.environ.get("SUPABASE_ACCESS_TOKEN", "")
    if not tok:
        raise RuntimeError(
            "SUPABASE_ACCESS_TOKEN غير موجود في البيئة — ضعه قبل التشغيل (لا يُطبع أبدًا)"
        )
    return tok


def request(method: str, url: str, data: bytes | None = None,
            content_type: str | None = None) -> tuple[int, object]:
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Authorization", f"Bearer {token()}")
    if content_type:
        req.add_header("Content-Type", content_type)
    try:
        # الكتم مبرَّر: الرابط مبني دائمًا من مضيف ثابت (api.supabase.com)
        # + مسار بوسائط المشغّل نفسه (مرجع المشروع واسم الدالة) — لا بيانات
        # مستخدم ولا مدخلات بعيدة تتحكم فيه، فلا وصول لملفات محلية ممكن.
        with urllib.request.urlopen(req, timeout=120) as resp:  # nosemgrep: python.lang.security.audit.dynamic-urllib-use-detected.dynamic-urllib-use-detected
            body = resp.read().decode("utf-8", errors="replace")
            return resp.status, json.loads(body) if body else {}
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")[:1500]
        raise RuntimeError(f"HTTP {e.code} from {url}: {body}") from None


def build_multipart(slug: str, verify_jwt: bool,
                    files: list[tuple[str, bytes]]) -> bytes:
    """جسم multipart بصيغة نقطة functions/deploy المُثبَتة:
    جزء metadata (JSON: name + verify_jwt + entrypoint_path) ثم جزء
    باسم file لكل ملف من ملفات الدالة."""
    meta = json.dumps({
        "name": slug,
        "verify_jwt": verify_jwt,
        "entrypoint_path": "index.ts",
    }).encode()
    out = bytearray()
    out += f"--{BOUNDARY}\r\n".encode()
    out += b'Content-Disposition: form-data; name="metadata"\r\n'
    out += b"Content-Type: application/json\r\n\r\n"
    out += meta + b"\r\n"
    for name, blob in files:
        out += f"--{BOUNDARY}\r\n".encode()
        out += f'Content-Disposition: form-data; name="file"; filename="{name}"\r\n'.encode()
        out += b"Content-Type: application/typescript\r\n\r\n"
        out += blob + b"\r\n"
    out += f"--{BOUNDARY}--\r\n".encode()
    return bytes(out)


def cmd_list(ref: str) -> int:
    _, fns = request("GET", f"{BASE}/v1/projects/{ref}/functions")
    for f in fns if isinstance(fns, list) else []:
        print(f.get("slug"), f.get("status"), "verify_jwt=", f.get("verify_jwt"))
    return 0


def cmd_deploy(ref: str, slug: str, directory: str, verify_jwt: bool,
               dry_run: bool) -> int:
    if not os.path.isdir(directory):
        raise RuntimeError(f"مجلد الدالة غير موجود: {directory}")
    files: list[tuple[str, bytes]] = []
    for name in sorted(os.listdir(directory)):
        path = os.path.join(directory, name)
        if os.path.isfile(path):
            with open(path, "rb") as fh:
                files.append((name, fh.read()))
    if not any(name == "index.ts" for name, _ in files):
        raise RuntimeError(f"لا يوجد index.ts في {directory} — نقطة الدخول مطلوبة")
    body = build_multipart(slug, verify_jwt, files)
    if dry_run:
        print(f"dry-run: POST /v1/projects/{ref}/functions/deploy?slug={slug}")
        print(f"  metadata: name={slug} verify_jwt={verify_jwt} entrypoint_path=index.ts")
        for name, blob in files:
            print(f"  file part: {name} ({len(blob)} bytes)")
        print(f"  total body: {len(body)} bytes — لم يُرسَل شيء")
        return 0
    status, resp = request(
        "POST", f"{BASE}/v1/projects/{ref}/functions/deploy?slug={slug}",
        data=body, content_type=f"multipart/form-data; boundary={BOUNDARY}")
    state = resp.get("status") if isinstance(resp, dict) else None
    print(f"function {slug}: HTTP {status} status={state}")
    return 0


def main() -> int:
    args = sys.argv[1:]
    if len(args) < 2:
        print(__doc__)
        return 1
    cmd, ref = args[0], args[1]
    if cmd == "list" and len(args) == 2:
        return cmd_list(ref)
    if cmd == "deploy" and len(args) >= 3:
        slug = args[2]
        directory = f"supabase/functions/{slug}"
        verify_jwt = True
        dry_run = False
        rest = args[3:]
        i = 0
        while i < len(rest):
            if rest[i] == "--dir" and i + 1 < len(rest):
                directory = rest[i + 1]
                i += 2
            elif rest[i] == "--no-verify-jwt":
                verify_jwt = False
                i += 1
            elif rest[i] == "--dry-run":
                dry_run = True
                i += 1
            else:
                print(__doc__)
                return 1
        return cmd_deploy(ref, slug, directory, verify_jwt, dry_run)
    print(__doc__)
    return 1


if __name__ == "__main__":
    sys.exit(main())
