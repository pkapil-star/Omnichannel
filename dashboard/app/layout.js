import './globals.css';
import AuthGuard from '../components/AuthGuard';

export const metadata = {
  title: 'Omnichannel Dashboard',
  description: 'AI-powered owner inbox for local businesses',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthGuard>{children}</AuthGuard>
      </body>
    </html>
  );
}
