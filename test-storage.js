import { initializeApp } from "firebase/app";
import { getStorage, ref, uploadString } from "firebase/storage";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import fs from "fs";

async function test() {
  const config = JSON.parse(fs.readFileSync('firebase-applet-config.json'));
  const app = initializeApp(config);
  const auth = getAuth(app);
  const storage = getStorage(app);
  
  await signInWithEmailAndPassword(auth, 'superviseur@hiswaca.org', 'password');
  
  const storageRef = ref(storage, 'test.txt');
  try {
    await uploadString(storageRef, 'hello world');
    console.log("Storage upload successful!");
  } catch (err) {
    console.error("Storage error:", err.code, err.message);
  }
  process.exit();
}
test();
