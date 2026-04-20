import './globals.css'

export const metadata = {
  title: 'Kenosis Prayer App',
  description: 'Prayer meeting attendance and prayer point management',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
