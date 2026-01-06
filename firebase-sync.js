// Firebase Configuration
// This is a public config - safe to expose in client-side code
const firebaseConfig = {
    apiKey: "AIzaSyBX8vM9K_Hp3QzYzxJW8vQ7NW5L8ZzKJ0k",
    authDomain: "productivity-app-sync.firebaseapp.com",
    databaseURL: "https://productivity-app-sync-default-rtdb.firebaseio.com",
    projectId: "productivity-app-sync",
    storageBucket: "productivity-app-sync.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef123456"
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
