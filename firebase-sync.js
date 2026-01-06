// Firebase Configuration
// This is a public config - safe to expose in client-side code
const firebaseConfig = {
    apiKey: "AIzaSyBHFEMaU6UAHQ_CC6My6_X_UbNo84e5vAU",
    authDomain: "productivity-app-sync-8ffbb.firebaseapp.com",
    databaseURL: "https://productivity-app-sync-8ffbb-default-rtdb.firebaseio.com",
    projectId: "productivity-app-sync-8ffbb",
    storageBucket: "productivity-app-sync-8ffbb.firebasestorage.app",
    messagingSenderId: "671515256684",
    appId: "1:671515256684:web:1c4a0cfb784aebb03b7549"
};

// Initialize Firebase
let firebaseApp = null;
let database = null;
let userDataRef = null;
let syncEnabled = false;

function initializeFirebase() {
    try {
        if (!firebase) {
            console.error('Firebase SDK not loaded');
            return false;
        }

        firebaseApp = firebase.initializeApp(firebaseConfig);
        database = firebase.database();
        return true;
    } catch (error) {
        console.error('Firebase initialization error:', error);
        return false;
    }
}

function setupFirebaseSync(pin) {
    if (!database) return false;

    try {
        // Create reference to user's data using their PIN
        userDataRef = database.ref(`users/pin_${pin}`);
        syncEnabled = true;

        // Listen for remote changes
        userDataRef.on('value', (snapshot) => {
            const remoteData = snapshot.val();
            if (remoteData && remoteData.tasks) {
                // Merge remote data with local
                mergeRemoteData(remoteData);
            }
        });

        return true;
    } catch (error) {
        console.error('Firebase sync setup error:', error);
        return false;
    }
}

function syncToFirebase(data) {
    if (!syncEnabled || !userDataRef) return;

    try {
        // Update sync status
        updateSyncStatus('syncing');

        // Upload data to Firebase
        userDataRef.set({
            tasks: data.tasks,
            dailyLog: data.dailyLog || {},
            lastUpdated: firebase.database.ServerValue.TIMESTAMP
        }).then(() => {
            updateSyncStatus('synced');
        }).catch((error) => {
            console.error('Sync error:', error);
            updateSyncStatus('error');
        });
    } catch (error) {
        console.error('Firebase sync error:', error);
    }
}

function mergeRemoteData(remoteData) {
    // Merge strategy: Remote wins for most recent data
    if (remoteData.tasks) {
        appState.tasks = remoteData.tasks;
        saveDataLocally(); // Also save to localStorage as backup
        renderTasks();
        renderTimeline();
        updateAnalytics();
        updateProductivityScore();
    }
}

function updateSyncStatus(status) {
    const statusEl = document.getElementById('syncStatus');
    const textEl = statusEl.querySelector('.sync-text');

    statusEl.classList.remove('syncing', 'synced', 'error');

    switch (status) {
        case 'syncing':
            statusEl.classList.add('syncing');
            textEl.textContent = 'Syncing...';
            break;
        case 'synced':
            statusEl.classList.add('synced');
            textEl.textContent = 'Synced';
            break;
        case 'error':
            textEl.textContent = 'Sync Error';
            break;
        default:
            textEl.textContent = 'Local';
    }
}

function disconnectFirebase() {
    if (userDataRef) {
        userDataRef.off();
        userDataRef = null;
    }
    syncEnabled = false;
    updateSyncStatus('local');
}
