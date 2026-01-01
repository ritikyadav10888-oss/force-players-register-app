const { initializeApp } = require('firebase/app');
const { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, doc, setDoc } = require('firebase/firestore');

const firebaseConfig = {
    apiKey: "AIzaSyAIXYzil9YlYrpk5xKAtR1-n64CgvErw_M",
    authDomain: "force-player-register-app.firebaseapp.com",
    projectId: "force-player-register-app",
    storageBucket: "force-player-register-app.firebasestorage.app",
    messagingSenderId: "821807942524",
    appId: "1:821807942524:web:7c9c6542bfe8dd629872f9",
    measurementId: "G-D4FNC9PTNB"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Seeding ALL variations of the requested emails
const owners = [
    { email: 'ritkyadav10888@gmail.com', password: 'Admin123' },
    { email: 'ritikyadav10888@gmail.com', password: 'Admin123' },
    { email: 'priyanshu.force@gmail.com', password: '@dm!n381' }
];

async function seed() {
    console.log("Seeding owners (Comprehensive Attempt)...");
    for (const owner of owners) {
        try {
            let userCredential;
            let user;

            try {
                userCredential = await signInWithEmailAndPassword(auth, owner.email, owner.password);
                user = userCredential.user;
                console.log(`[EXISTING] ${owner.email}`);
            } catch (loginError) {
                try {
                    userCredential = await createUserWithEmailAndPassword(auth, owner.email, owner.password);
                    user = userCredential.user;
                    console.log(`[CREATED] ${owner.email}`);
                } catch (createError) {
                    console.error(`[FAILED] ${owner.email}:`, createError.message);
                    continue;
                }
            }

            if (user) {
                await setDoc(doc(db, 'users', user.uid), {
                    email: owner.email,
                    role: 'owner',
                    seededAt: new Date().toISOString()
                }, { merge: true });
            }
        } catch (error) {
            console.error(`[ERROR] ${owner.email}:`, error.message);
        }
    }
    console.log("Seed Complete.");
    process.exit(0);
}

seed();
