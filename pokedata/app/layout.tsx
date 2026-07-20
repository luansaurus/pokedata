import type { Metadata } from "next";
import { Nunito, Press_Start_2P } from "next/font/google";
import "./globals.css";
import { UserProvider } from "../contexts/UserContext";
import ScrollControls from "@/components/layout/ScrollControls";
import Header from "@/components/Header";

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
});

const pixel = Press_Start_2P({
  subsets: ["latin"],
  variable: "--font-pixel",
  weight: "400",
});

export const metadata: Metadata = {
  title: "PokéData",
  description: "Pokémon data explorer and team builder",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${nunito.variable} ${pixel.variable}`}>

      <body className="font-sans">
        <UserProvider>
          <Header />
          {children}
        </UserProvider>
        <ScrollControls />
      </body>
    </html>
  );
}