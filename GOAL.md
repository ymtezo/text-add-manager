# AndroidTextAddManager Goal

Android端末から、指定したMarkdown保管場所へテキストを素早く安全に追加・検索し、ユーザーが制御できるGit同期で複数端末へ反映できるアプリを作る。

## 成功条件

- widgetとアプリから対象ファイルへ追記できる。
- directory、branch、同期先をユーザーが明示設定できる。
- offline時も入力を失わず、後から同期できる。
- background syncとupdateが失敗しても既存データを壊さない。
- Android build、TypeScript、主要service testがCIで成功する。

## 非目標

- tokenや署名鍵の自動発行・Git追跡。
- ユーザー確認なしのforce pushやデータ削除。
- Android固有機能を不完全なWeb互換層で置き換えること。
