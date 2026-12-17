import { Alert, Platform } from 'react-native';
import RNFS from 'react-native-fs';
import FileViewer from 'react-native-file-viewer';

export const checkAndUpdateApp = async (downloadUrl: string, versionTag: string) => {
    if (Platform.OS !== 'android') {
        console.log('Update feature is only available on Android');
        return;
    }

    try {
        Alert.alert(
            "アップデートのお知らせ",
            `最新バージョン (${versionTag}) が見つかりました。ダウンロードして更新しますか？\n（※再起動が必要です）`,
            [
                { text: "キャンセル", style: "cancel" },
                {
                    text: "アップデート",
                    onPress: () => downloadAndInstallApk(downloadUrl)
                }
            ]
        );
    } catch (error) {
        console.error("Update check failed", error);
    }
};

const downloadAndInstallApk = async (url: string) => {
    const apkPath = `${RNFS.DocumentDirectoryPath}/update.apk`;

    try {
        console.log("Downloading APK to:", apkPath);

        // Remove old APK if exists
        const exists = await RNFS.exists(apkPath);
        if (exists) {
            await RNFS.unlink(apkPath);
        }

        const downloadResult = await RNFS.downloadFile({
            fromUrl: url,
            toFile: apkPath,
            background: true,
        }).promise;

        if (downloadResult.statusCode === 200) {
            console.log("Download complete, launching installer...");
            // Open the downloaded APK
            await FileViewer.open(apkPath, {
                showOpenWithDialog: false,
                mimeType: 'application/vnd.android.package-archive'
            });
        } else {
            throw new Error(`Download failed with status ${downloadResult.statusCode}`);
        }
    } catch (error) {
        console.error("Failed to download or install APK", error);
        Alert.alert("エラー", "アップデートのダウンロードに失敗しました。");
    }
};
