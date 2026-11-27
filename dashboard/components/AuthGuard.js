'use client';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, isOwner } from '../lib/firebase';

// Shows pages only to the signed-in owner. This hides the UI; real data protection is the API checking the ID token.
export default function AuthGuard({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);
  const isLogin = pathname.startsWith('/login');

  useEffect(() => {
    if (isLogin) return;
    if (!auth) {
      router.replace('/login');
      return;
    }
    return onAuthStateChanged(auth, (user) => (isOwner(user) ? setAllowed(true) : router.replace('/login')));
  }, [isLogin, router]);

  return isLogin || allowed ? children : null;
}
