import Head from "next/head";
import styles from "./Page.module.css";
import React from "react";
import theme from "../theme";
import { ThemeProvider } from "@mui/material/styles";
import Children from "./Children";

export default function Page({ children }: Children) {
  return (
    <div className={styles.container}>
      <Head>
        <title>Overtimer</title>
        <meta
          name="viewport"
          content="minimum-scale=1, initial-scale=1, width=device-width, shrink-to-fit=no, user-scalable=no, viewport-fit=cover"
        />
        <meta name="" content="Overtimer" />
        <link rel="icon" href="/favicon.ico" />
        <link
          rel="icon"
          type="image/png"
          sizes="32x32"
          href="/favicon-32x32.png"
        />
        <link
          rel="icon"
          type="image/png"
          sizes="16x16"
          href="/favicon-16x16.png"
        />
        <link rel="manifest" href="/manifest.json" />
        <link
          rel="apple-touch-icon"
          href="/icons/ic_launcher/web_hi_res_512.png"
        ></link>
        <meta name="theme-color" content="#317EFB" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css?family=Roboto:300,400,500,700&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/icon?family=Material+Icons"
        />
      </Head>

      <main className={styles.main}>
        <ThemeProvider theme={theme}>{children}</ThemeProvider>
      </main>
    </div>
  );
}
