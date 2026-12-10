import * as SecureStore from 'expo-secure-store';

const INSTALLATION_ID_KEY = 'appInstallationId';

let installationId: string | null = null;
let installationIdPromise: Promise<string> | null = null;

function createInstallationId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(
        /[xy]/g,
        (character) => {
            const randomValue = Math.floor(Math.random() * 16);
            const value =
                character === 'x'
                    ? randomValue
                    : (randomValue & 0x3) | 0x8;

            return value.toString(16);
        }
    );
}

export async function getInstallationId(): Promise<string> {
    if (installationId) {
        return installationId;
    }

    if (!installationIdPromise) {
        installationIdPromise = (async () => {
            const storedId =
                await SecureStore.getItemAsync(INSTALLATION_ID_KEY);

            if (storedId) {
                installationId = storedId;
                return storedId;
            }

            const newId = createInstallationId();
            await SecureStore.setItemAsync(INSTALLATION_ID_KEY, newId);
            installationId = newId;

            return newId;
        })();
    }

    try {
        return await installationIdPromise;
    } finally {
        installationIdPromise = null;
    }
}
