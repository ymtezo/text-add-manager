# AndroidTextAddManager Agent Instructions

- 共通エージェント方針: 既存データを保持し、force pushしない。
- credential、Git token、keystore、`local.properties`をGitやhandoffへ含めない。
- file操作・同期・updateでは既存データを保持し、force pushしない。
- AndroidとWebはplatform adapterを分離し、native-only moduleをWeb bundleへ混入させない。
- mergeは原則`--no-ff`、subtree使用時は`--no-squash`とする。
- 最終応答前に中央とローカルのhandoffを更新する。
