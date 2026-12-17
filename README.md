> [!IMPORTANT]
> ### 📦 このリポジトリは統合・移行されました
> 本リポジトリの機能プロンプトおよびソースコードは、統合スイート **[personal-journal-suite](https://github.com/ymtezo/personal-journal-suite/tree/main/packages/text-add-manager)** へ集約されました。  
> 今後の閲覧・保守・開発は **[personal-journal-suite](https://github.com/ymtezo/personal-journal-suite/tree/main/packages/text-add-manager)** をご参照ください。

---
﻿# AndroidTextAddManager

React Native / TypeScriptで構築した、端末上のMarkdown・デイリーノートへ素早くテキストを追加・検索するAndroidアプリです。位置情報、通知、Git同期、自動更新、Web previewの実装を含みます。

## 現在地

- Android widgetとReact Native画面
- ファイル選択・追記・検索
- isomorphic-gitによる同期
- background syncとin-app updateのfeature branch
- React Native Web向けadapterとVite preview

目標は[GOAL.md](GOAL.md)、現在の制約は[project state](system/project-state.json)を参照してください。

## 開発

```powershell
npm ci --legacy-peer-deps
npm run android
```

Android SDKの場所は追跡対象外の`android/local.properties`へ設定します。credential、repository token、署名鍵をcommitしないでください。

## Project Tracking

- Current agent-ready issue: [[agent-task] Separate native and Web contracts and resolve TypeScript errors.](https://github.com/ymtezo/AndroidTextAddManager/issues/2)
- Local state: `system/project-state.json`
- Local handoff: `system/handoff.md`



#OnceInstalledInPixel

