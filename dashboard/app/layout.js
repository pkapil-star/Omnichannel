import './globals.css';

export const metadata = {
  title: 'Omnichannel Dashboard',
  description: 'AI-powered owner inbox for local businesses',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
