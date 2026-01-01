import React, { createContext, useState, useEffect, useContext } from 'react';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { initializeApp } from "firebase/app";

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null); // auth user object
    const [userData, setUserData] = useState(null); // firestore user data (role, etc.)
    const [loading, setLoading] = useState(true);

    const OWNER_EMAILS = ['ritikyadav10888@gmail.com', 'ritkyadav10888@gmail.com', 'priyanshu.force@gmail.com'];

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            try {
                setUser(currentUser);
                if (currentUser) {
                    // Fetch role and other data
                    const docRef = doc(db, "users", currentUser.uid);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        setUserData(docSnap.data());
                    } else {
                        // Check if user is in written whitelist to auto-promote
                        let newUserData;
                        if (OWNER_EMAILS.includes(currentUser.email)) {
                            newUserData = { email: currentUser.email, role: 'owner' };
                        } else {
                            // Automatically create a guest profile if missing
                            console.log("No user data found, creating guest profile...");
                            newUserData = {
                                email: currentUser.email,
                                role: 'guest',
                                createdAt: new Date().toISOString()
                            };
                        }
                        await setDoc(docRef, newUserData);
                        setUserData(newUserData);
                    }
                } else {
                    setUserData(null);
                }
            } catch (error) {
                console.error("Auth State Error:", error);
                // Optionally verify if it's a permission error and alert?
            } finally {
                setLoading(false);
            }
        });

        return unsubscribe;
    }, []);

    const login = async (email, password) => {
        try {
            return await signInWithEmailAndPassword(auth, email.trim(), password);
        } catch (error) {
            console.error("Login Error:", error);
            throw error; // Let the screen handle the UI alert
        }
    };

    const register = async (email, password) => {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        let role = 'guest';
        if (OWNER_EMAILS.includes(email)) {
            role = 'owner';
        }

        await setDoc(doc(db, "users", user.uid), {
            email,
            role,
            createdAt: new Date().toISOString()
        });
        return user;
    };

    const logout = () => {
        return signOut(auth);
    };

    // Function for Owner to create an Organizer
    const createOrganizer = async (email, password, additionalData) => {
        // We need a secondary app to avoid logging out the current user (Owner)
        // We reuse the config from the main app.
        // Note: This requires the config to be exported or accessable.
        // I'll grab it from the main 'auth' object's app options if possible, or just re-import.
        // For simplicity, assuming same config as default app.

        try {
            const secondaryApp = initializeApp(auth.app.options, "SecondaryApp");
            const secondaryAuth = getAuth(secondaryApp);

            const userCredential = await createUserWithEmailAndPassword(secondaryAuth, email, password);
            const newUser = userCredential.user;

            // Set custom data in Firestore
            await setDoc(doc(db, "users", newUser.uid), {
                email: email,
                role: 'organizer',
                createdAt: new Date().toISOString(),
                createdBy: user.uid,
                ...additionalData
            });

            // Cleanup
            await signOut(secondaryAuth); // verify this doesn't affect main auth
            // Deleting app is recommended but 'deleteApp' is async and might be complex in RN.
            // For now, just signing out the secondary auth instance is usually enough.

            return newUser;
        } catch (error) {
            console.error("Error creating organizer:", error);
            throw error;
        }
    };

    // Function for Owner to update an Organizer
    const updateOrganizer = async (organizerId, updatedData) => {
        try {
            const docRef = doc(db, "users", organizerId);
            await setDoc(docRef, {
                ...updatedData,
                updatedAt: new Date().toISOString()
            }, { merge: true });
        } catch (error) {
            console.error("Error updating organizer:", error);
            throw error;
        }
    };

    return (
        <AuthContext.Provider value={{ user, userData, loading, login, register, logout, createOrganizer, updateOrganizer }}>
            {children}
        </AuthContext.Provider>
    );
};
