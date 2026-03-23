// Initialize Firebase
const firebaseConfig = {
    apiKey: "AIzaSyBJyjU6m1PbCBbG4GEImtV9r316rqU2OKU",
    authDomain: "sistemagerenciamento-54a16.firebaseapp.com",
    projectId: "sistemagerenciamento-54a16",
    storageBucket: "sistemagerenciamento-54a16.appspot.com",
    messagingSenderId: "272225424161",
    appId: "1:272225424161:web:732f2c6130a40dd284a460"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();