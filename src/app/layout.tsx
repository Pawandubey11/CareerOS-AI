import type { Metadata } from "next";
import "./globals.css";
export const metadata:Metadata={title:"CareerOS AI — Career clarity, with direction",description:"Discover roles, understand your fit, and build truthful applications."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}