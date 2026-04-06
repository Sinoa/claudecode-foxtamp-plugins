# マイグレーションパターンガイド

既存の小説プロジェクトで見られる一般的なディレクトリ構造と、標準構造へのマッピングルールを定義する。

## 一般的なプロジェクト構造パターン

### パターン1: フラット構造

すべてのファイルがルートディレクトリに配置されている。

```
project/
├── 第一章.md
├── 第二章.md
├── キャラ設定.md
├── 世界観.md
├── プロット.md
└── メモ.txt
```

**マッピング:**
- 章ファイル → `drafts/chapter_01.md`, `chapter_02.md`, ...
- キャラ設定 → `settings/characters/` 配下に分割
- 世界観 → `settings/world/overview.md`
- プロット → `settings/structure/plot_outline.md`
- メモ → `references/`

### パターン2: 原稿と設定の2層構造

原稿と設定資料が分かれている。

```
project/
├── 原稿/
│   ├── 01.md
│   ├── 02.md
│   └── ...
├── 設定/
│   ├── キャラクター.md
│   ├── 世界.md
│   └── 構成.md
└── README.md
```

**マッピング:**
- `原稿/` → `drafts/`（ファイル名を `chapter_XX.md` にリネーム）
- `設定/キャラクター.md` → `settings/characters/` に分割
- `設定/世界.md` → `settings/world/overview.md`
- `設定/構成.md` → `settings/structure/plot_outline.md`

### パターン3: 章ごとのディレクトリ構造

各章が個別のディレクトリを持つ。

```
project/
├── chapter01/
│   ├── draft.md
│   └── notes.md
├── chapter02/
│   ├── draft.md
│   └── notes.md
├── characters/
│   ├── hero.md
│   └── villain.md
└── worldbuilding/
    └── setting.md
```

**マッピング:**
- `chapterXX/draft.md` → `drafts/chapter_XX.md`
- `chapterXX/notes.md` → `references/` またはシーン計画として `settings/structure/` に統合
- `characters/` → `settings/characters/`
- `worldbuilding/` → `settings/world/`

### パターン4: 単一ファイル形式

全原稿が1ファイルにまとまっている。

```
project/
├── novel.md（または novel.txt）
└── notes.md
```

**マッピング:**
- `novel.md` → 章区切りを検出して `drafts/chapter_XX.md` に分割
- `notes.md` → 内容に応じて `settings/` または `references/` に分類

### パターン5: Scrivener / 執筆ツール風構造

執筆ツールからエクスポートされた構造。

```
project/
├── Manuscript/
│   ├── Part 1/
│   │   ├── Chapter 1.md
│   │   └── Chapter 2.md
│   └── Part 2/
│       └── Chapter 3.md
├── Characters/
│   └── ...
├── Places/
│   └── ...
└── Research/
    └── ...
```

**マッピング:**
- `Manuscript/` → `drafts/`（階層をフラット化、パート情報は章計画に記録）
- `Characters/` → `settings/characters/`
- `Places/` → `settings/world/geography.md` に統合
- `Research/` → `references/`

## ファイル分類のヒューリスティクス

ファイルの内容から分類を推定するためのルール。

### 原稿ファイルの判定

以下の特徴を持つファイルを原稿と判定する:

- 会話文（「」『』）を含む散文
- 章タイトル（「第X章」「Chapter X」`# 第X章`）で始まる
- 地の文と会話文が交互に出現する
- 文字数が一定以上（目安: 1,000文字以上）
- ファイル名に「章」「chapter」「draft」「本文」「原稿」を含む

### キャラクター設定の判定

- 「名前」「年齢」「性別」「性格」「外見」等の項目がある
- 「一人称」「口調」「語尾」等の口調設定がある
- ファイル名に「キャラ」「character」「人物」「登場人物」を含む
- テーブル形式でプロフィールが記載されている

### 世界設定の判定

- 「世界」「舞台」「地理」「文化」「歴史」「魔法」「技術」等のキーワード
- ファイル名に「世界」「world」「setting」「舞台」「設定」を含む
- 地図・地理・国家・勢力等の記述

### 構成資料の判定

- 「あらすじ」「プロット」「構成」「章立て」等のキーワード
- 章番号とタイトルの一覧
- 起承転結・三幕構成等の構造的な記述
- ファイル名に「プロット」「plot」「構成」「outline」「structure」を含む

### 参考資料の判定

- 上記のいずれにも該当しないメモ・調査結果
- 「参考」「メモ」「TODO」「アイデア」等のキーワード
- URL・引用・外部情報のまとめ

## ファイル名のマッピングルール

### 章ファイルの命名規則変換

| 既存の命名パターン | 変換先 |
|---|---|
| `第一章.md`, `第二章.md` | `chapter_01.md`, `chapter_02.md` |
| `01.md`, `02.md` | `chapter_01.md`, `chapter_02.md` |
| `chapter1.md`, `chapter2.md` | `chapter_01.md`, `chapter_02.md` |
| `Ch01.md`, `Ch02.md` | `chapter_01.md`, `chapter_02.md` |
| `prologue.md` | `chapter_00.md`（または `prologue.md` のまま） |
| `epilogue.md` | `chapter_XX.md`（最終章の次の番号、または `epilogue.md` のまま） |
| `interlude.md` | ユーザーに確認（章番号の割り当て） |

漢数字から算用数字への変換:
- 一→1, 二→2, 三→3, 四→4, 五→5, 六→6, 七→7, 八→8, 九→9, 十→10
- 十一→11, 十二→12, ..., 二十→20, 二十一→21, ...

### キャラクター設定ファイルの命名

- キャラクター名をファイル名にする（例: `settings/characters/田中太郎.md`）
- 英数字・日本語のいずれも使用可
- 複数キャラが1ファイルにまとまっている場合はキャラごとに分割

### 世界設定ファイルの命名

既存の内容を以下の標準ファイルにマッピングする:

| 内容 | マッピング先 |
|------|------------|
| 世界の概要・基本設定 | `settings/world/overview.md` |
| 地理・地図・場所 | `settings/world/geography.md` |
| 文化・風習・宗教 | `settings/world/culture.md` |
| 魔法・技術・体系 | `settings/world/systems.md` |
| 歴史・年表 | `settings/world/history.md` |
| 勢力・組織・国家 | `settings/world/factions.md` |

## テキストファイルのMarkdown変換ルール

`.txt` ファイルを `.md` に変換する際のルール:

1. ファイル冒頭に適切なMarkdownヘッダー（`# タイトル`）を追加
2. 段落区切り（空行）がない場合、文の切れ目で空行を挿入
3. 箇条書きを検出してMarkdownリスト記法に変換
4. テーブル風の記述をMarkdownテーブルに変換
5. 元のテキストの内容は一切変更しない（フォーマットの変換のみ）

## 章分割のルール

単一ファイルに全原稿がまとまっている場合の分割ルール:

### 章区切りの検出パターン

以下のパターンを章の区切りとして検出する（優先順）:

1. `# 第X章` / `## 第X章` — Markdownヘッダー形式
2. `第X章` が行頭にある（前後に空行） — プレーンテキスト形式
3. `Chapter X` / `CHAPTER X` — 英語形式
4. `---` や `***` の区切り線 + 章タイトル
5. 連続する空行（3行以上）+ 章タイトルらしき行

### 分割時の注意

- 章の区切りが不明確な場合はユーザーに確認する
- プロローグ・エピローグ・幕間等の特殊な章も検出する
- 分割後に各章ファイルの先頭に標準ヘッダーを付加する
