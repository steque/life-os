#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
下载并优化站点使用的摄影图片。

用法：python scripts/fetch_images.py [--force]

- 来源：Unsplash（https://unsplash.com/license，Unsplash License）
- 做法：从 images.unsplash.com 下载指定尺寸的图片，转换为 WebP 后保存到 assets/images/
- 结果：content/images.json（键名 → 本地文件、alt、尺寸、来源与授权），供 scripts/build.mjs 使用
- 所有图片都下载到本地，页面中不引用任何远程图片地址
"""
import io
import json
import os
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# key, unsplash photo id, 输出路径, 目标宽度, WebP 质量, alt 文本
IMAGES = [
    ("hero-ridge", "photo-1469474968028-56623f02e42e", "assets/images/hero/hero-ridge.webp", 1700, 80,
     "晨光中云雾缭绕的青翠山谷与远处层叠的群山"),
    # 人生方向
    ("direction-a", "photo-1506905925346-21bda4d32df4", "assets/images/modules/direction-a.webp", 1280, 80,
     "日出时分，雪山峰顶从翻涌的云海中露出"),
    ("direction-b", "photo-1500534314209-a25ddb2bd429", "assets/images/modules/direction-b.webp", 1280, 80,
     "层层叠叠的远山在薄雾中若隐若现"),
    ("direction-c", "photo-1499209974431-9dddcece7f88", "assets/images/modules/direction-c.webp", 1280, 80,
     "一个人在山顶日出时张开双臂面向远方"),
    ("direction-d", "photo-1472214103451-9374bd1c798e", "assets/images/modules/direction-d.webp", 1280, 80,
     "绿色山丘上的石圈与远处的晚霞"),
    # 目标管理
    ("goal-a", "photo-1454165804606-c3d57bc86b40", "assets/images/modules/goal-a.webp", 1280, 80,
     "两个人在笔记本电脑前用笔记本讨论并规划目标"),
    ("goal-b", "photo-1461896836934-ffe607ba8211", "assets/images/modules/goal-b.webp", 1280, 80,
     "运动员在红色跑道上做起跑准备"),
    ("goal-c", "photo-1464822759023-fed622ff2c3b", "assets/images/modules/goal-c.webp", 1280, 80,
     "蓝天下的山谷与远处层叠的群山"),
    ("goal-d", "photo-1517842645767-c639042777db", "assets/images/modules/goal-d.webp", 1280, 80,
     "木桌上放着写有笔记的笔记本、钢笔与眼镜"),
    # 时间管理
    ("time-a", "photo-1499750310107-5fef28a66643", "assets/images/modules/time-a.webp", 1280, 80,
     "晨光中的书桌：笔记本电脑、咖啡杯与笔记本"),
    ("time-b", "photo-1484480974693-6ca0a78fb36b", "assets/images/modules/time-b.webp", 1280, 80,
     "一只手拿着钢笔在日程本上写下计划"),
    ("time-c", "photo-1516321318423-f06f85e504b3", "assets/images/modules/time-c.webp", 1280, 80,
     "双手在笔记本电脑上专注工作"),
    ("time-d", "photo-1501504905252-473c47e087f8", "assets/images/modules/time-d.webp", 1280, 80,
     "摆着笔记本电脑、摊开的笔记本与咖啡的整洁桌面"),
    # 精力管理
    ("energy-a", "photo-1506126613408-eca07ce68773", "assets/images/modules/energy-a.webp", 1280, 80,
     "夕阳下的海边，一个人静坐冥想"),
    ("energy-b", "photo-1552674605-db6ffd4facb5", "assets/images/modules/energy-b.webp", 1280, 80,
     "傍晚逆光中奔跑的人群剪影"),
    ("energy-c", "photo-1518495973542-4542c06a5843", "assets/images/modules/energy-c.webp", 1280, 80,
     "仰望树冠，阳光透过枝叶洒下"),
    ("energy-d", "photo-1507525428034-b723cf961d3e", "assets/images/modules/energy-d.webp", 1280, 80,
     "清晨海滩上的柔和阳光与缓缓涌来的海浪"),
    # 习惯与执行
    ("habit-a", "photo-1476480862126-209bfaa8edc8", "assets/images/modules/habit-a.webp", 1280, 80,
     "一双跑鞋踏在石阶上，象征日复一日的行动"),
    ("habit-b", "photo-1509042239860-f550ce710b93", "assets/images/modules/habit-b.webp", 1280, 80,
     "清晨窗边的咖啡杯与绿植"),
    ("habit-c", "photo-1434030216411-0b793f4b4173", "assets/images/modules/habit-c.webp", 1280, 80,
     "一只手拿着笔在计划表上书写，旁边是一杯咖啡"),
    ("habit-d", "photo-1447752875215-b2761acb3c5d", "assets/images/modules/habit-d.webp", 1280, 80,
     "森林中通向远方的木桥步道"),
    # 知识与成长
    ("learn-a", "photo-1481627834876-b7833e8f5570", "assets/images/modules/learn-a.webp", 1280, 80,
     "灯光柔和的长廊图书馆，两侧是高大的书架"),
    ("learn-b", "photo-1513475382585-d06e58bcb0e0", "assets/images/modules/learn-b.webp", 1280, 80,
     "一只手从书架上取下一本书"),
    ("learn-c", "photo-1497633762265-9d179a990aa6", "assets/images/modules/learn-c.webp", 1280, 80,
     "一摞色彩柔和的书籍"),
    ("learn-d", "photo-1507842217343-583bb7270b66", "assets/images/modules/learn-d.webp", 1280, 80,
     "摆满书籍的整面书架"),
    # 生活平衡
    ("balance-a", "photo-1511895426328-dc8714191300", "assets/images/modules/balance-a.webp", 1280, 80,
     "一群朋友在日落时分的海边并肩而立"),
    ("balance-b", "photo-1476703993599-0035a21b17a9", "assets/images/modules/balance-b.webp", 1280, 80,
     "母亲和两个孩子在沙发上一起看书"),
    ("balance-c", "photo-1490645935967-10de6ba17061", "assets/images/modules/balance-c.webp", 1280, 80,
     "一碗色彩丰富的健康蔬菜餐"),
    ("balance-d", "photo-1556911220-bff31c812dba", "assets/images/modules/balance-d.webp", 1280, 80,
     "明亮整洁的厨房，有人正在准备晚餐"),
    # 人生复盘
    ("review-a", "photo-1455390582262-044cdead277a", "assets/images/modules/review-a.webp", 1280, 80,
     "钢笔在纸上写下整页文字的特写"),
    ("review-b", "photo-1519681393784-d120267933ba", "assets/images/modules/review-b.webp", 1280, 80,
     "银河下的山峦与静谧的夜空"),
    ("review-c", "photo-1491841550275-ad7854e35ca6", "assets/images/modules/review-c.webp", 1280, 80,
     "黄昏中坐在山丘上阅读的人影"),
    ("review-d", "photo-1476514525535-07fb3b4ae5f1", "assets/images/modules/review-d.webp", 1280, 80,
     "木船船头指向阿尔卑斯山间的湖泊与群山"),
]

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) LifeOSStaticSiteBuilder/1.0"


def curl_download(url, out_path, tries=4, timeout=45):
    for attempt in range(tries):
        res = subprocess.run(
            ["curl", "-s", "-L", "-m", str(timeout), "-A", UA, "-o", out_path, "-w", "%{http_code}", url],
            capture_output=True, text=True,
        )
        if res.stdout.strip() == "200" and os.path.exists(out_path) and os.path.getsize(out_path) > 4000:
            return True
    if os.path.exists(out_path):
        os.remove(out_path)
    return False


def fetch_one(item):
    key, pid, rel_path, width, quality, alt = item
    full_path = os.path.join(ROOT, rel_path)
    if os.path.exists(full_path) and os.path.getsize(full_path) > 5000 and "--force" not in sys.argv:
        with Image.open(full_path) as im:
            w, h = im.size
        return key, {"file": rel_path, "alt": alt, "width": w, "height": h,
                     "author": "Unsplash 社区摄影师", "license": "Unsplash License",
                     "licenseUrl": "https://unsplash.com/license",
                     "source": "https://images.unsplash.com/" + pid}, "cached"

    tmp = os.path.join(ROOT, ".cache", key + ".jpg")
    os.makedirs(os.path.dirname(tmp), exist_ok=True)
    url = "https://images.unsplash.com/%s?w=%d&q=85&fm=jpg&fit=max" % (pid, width)
    if not curl_download(url, tmp):
        return key, None, "download failed: " + url
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    try:
        with Image.open(tmp) as im:
            im = im.convert("RGB")
            # 过大的图片按目标宽度等比缩放
            if im.width > width:
                im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
            im.save(full_path, "WEBP", quality=quality, method=6)
            w, h = im.size
    except Exception as exc:  # noqa: BLE001
        return key, None, "convert failed: %s" % exc
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    return key, {"file": rel_path, "alt": alt, "width": w, "height": h,
                 "author": "Unsplash 社区摄影师", "license": "Unsplash License",
                 "licenseUrl": "https://unsplash.com/license",
                 "source": "https://images.unsplash.com/" + pid}, "ok"


def main():
    results = {}
    errors = []
    with ThreadPoolExecutor(max_workers=4) as pool:
        for key, meta, status in pool.map(fetch_one, IMAGES):
            if meta is None:
                errors.append((key, status))
                print("[FAIL]", key, status)
            else:
                results[key] = meta
                print("[%s] %s -> %s (%dx%d)" % ("ok" if status == "ok" else "cache", key, meta["file"], meta["width"], meta["height"]))
    if errors:
        print("\n%d 张图片下载失败，未写入 images.json。" % len(errors))
        sys.exit(1)
    out_path = os.path.join(ROOT, "content", "images.json")
    with open(out_path, "w", encoding="utf-8", newline="\n") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
        f.write("\n")
    total = sum(os.path.getsize(os.path.join(ROOT, m["file"])) for m in results.values())
    print("\n完成：%d 张图片，总大小 %.1f KB，已写入 content/images.json" % (len(results), total / 1024))


if __name__ == "__main__":
    main()
