# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Mục đích
Dự án cá nhân: PWA offline luyện đề PMP hằng ngày. Spec: `docs/superpowers/specs/2026-11-22-pmp-practice-pwa-design.md`. Công nghệ: Vanilla JS/HTML/CSS, không bước build, host GitHub Pages.

## Cấu trúc thư mục
- `docs/superpowers/specs/` – spec thiết kế
- `notes/`     – ghi chú học tập theo chủ đề
- `resources/` – tài liệu tham khảo (PMBOK, đề thi mẫu...)
- `scratch/`   – nháp tạm, không quan trọng
- `.claude/commands/` – slash command riêng
- `.claude/agents/`   – subagent riêng
- `.claude/skills/`   – skill riêng

## Quy ước
- Giao diện app và câu hỏi khi làm bài bằng tiếng Anh; bản dịch/giải thích tiếng Việt chỉ hiện sau khi trả lời.
- Spec viết bằng tiếng Việt.
