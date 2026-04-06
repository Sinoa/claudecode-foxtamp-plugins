# Novel Writing Assistant

キャラクター設定・世界観・物語構成の構築から、実際の執筆・整合性チェック・出版用出力までを一貫して支援する Claude Code プラグインです。日本語小説の執筆に最適化されています。

## 機能

| スキル | コマンド | 説明 |
|--------|---------|------|
| プロジェクト初期化 | `/novel-project-init` | 小説プロジェクトのディレクトリ構造と初期ファイルを生成 |
| キャラ設定構築 | `/character-building` | 対話的にキャラクタープロフィールを構築（口調設計含む） |
| 世界観構築 | `/world-building` | 地理・文化・体系・歴史・勢力を体系的に設計 |
| 構成構築 | `/story-structure` | 規模（短編〜シリーズ）に応じた物語構成を設計 |
| シーン執筆 | `/scene-writing` | 設定に基づいた一貫性のあるシーン/章を執筆 |
| 整合性チェック | `/consistency-check` | 設定間・原稿間の矛盾や不整合を検出 |
| パブリッシュ | `/publish` | 原稿を出版用形式（PlainText/Markdown/HTML）に変換・出力 |
| マイグレーション | `/migrate` | 既存の小説プロジェクトをプラグインの標準構造に変換 |

## 使い方

### Claude Code から自動的に使用される場合

プラグインをインストールすると、以下のようなプロンプトで自動的にトリガーされます:

- 「キャラを作りたい」→ character-building
- 「世界観を考えよう」→ world-building
- 「構成を練りたい」→ story-structure
- 「続きを書いて」→ scene-writing
- 「矛盾がないか確認して」→ consistency-check
- 「原稿を出力したい」→ publish
- 「プロジェクトを移行したい」→ migrate

スラッシュコマンド（`/character-building`、`/scene-writing` など）で明示的に呼び出すこともできます。

### 推奨ワークフロー

```
1. プロジェクト初期化  →  ディレクトリ構造の生成
         ↓
2. 世界観構築          →  舞台・ルール・体系の設計
         ↓
3. キャラ設定構築      →  登場人物の詳細設計
         ↓
4. 構成構築            →  プロット・章立て・アーク設計
         ↓
5. シーン執筆          →  実際の原稿執筆
         ↓
6. 整合性チェック      →  矛盾の検出と修正
         ↓
7. パブリッシュ        →  出版用形式での最終出力
```

順番は固定ではなく、必要に応じてどのスキルからでも使用できます。

## スキル構成

```
skills/
  novel-project-init/
    SKILL.md                # プロジェクト初期化スキル定義
  character-building/
    SKILL.md                # キャラクター設定構築スキル定義
    references/             # キャラテンプレート・口調設計ガイド
  world-building/
    SKILL.md                # 世界観構築スキル定義
    references/             # 世界テンプレート・体系設計ガイド
  story-structure/
    SKILL.md                # 物語構成設計スキル定義
    references/             # 構成テンプレート・アーク設計ガイド
  scene-writing/
    SKILL.md                # シーン執筆スキル定義
    references/             # 文章技法ガイド
  consistency-check/
    SKILL.md                # 整合性チェックスキル定義
  publish/
    SKILL.md                # パブリッシュスキル定義
    references/             # フォーマットガイド・HTMLスタイル
  migrate/
    SKILL.md                # マイグレーションスキル定義
    references/             # マイグレーションパターン
agents/
  consistency-reviewer.md   # 整合性レビューエージェント定義
```

## 生成されるプロジェクト構造

`/novel-project-init` で生成される小説プロジェクトのディレクトリ構造:

```
novel-project/
├── CLAUDE.md                     # プロジェクトコンテキスト
├── settings/
│   ├── characters/               # キャラクター設定
│   │   ├── {character_name}.md   # 個別プロフィール
│   │   └── relationships.md      # 人物相関図
│   ├── world/                    # 世界設定
│   │   ├── overview.md           # 世界観概要
│   │   ├── geography.md          # 地理
│   │   ├── culture.md            # 文化
│   │   ├── systems.md            # 体系（魔法・技術等）
│   │   ├── history.md            # 歴史
│   │   └── factions.md           # 勢力
│   └── structure/                # 構成設計
│       ├── plot_outline.md       # プロット概要
│       ├── chapter_plan.md       # 章別計画
│       └── arc_design.md         # アーク設計
├── drafts/                       # 原稿
│   ├── chapter_01.md
│   └── ...
├── references/
│   └── quick_reference.md        # クイックリファレンス
└── publications/                 # パブリッシュ出力
    ├── plaintext/                # PlainText形式
    ├── markdown/                 # Markdown形式
    └── html/                     # HTML形式
```

## 対応する規模

| 規模 | 文字数目安 | 構成手法 |
|------|-----------|---------|
| 短編 | 5,000〜20,000字 | 起承転結 / 序破急 |
| 中編 | 20,000〜100,000字 | 3幕構成 / 4幕構成 |
| 長編 | 100,000字以上 | 多重アーク構成 |
| シリーズ | 複数巻 | 巻別アーク + メタアーク |

## ライセンス

zlib
