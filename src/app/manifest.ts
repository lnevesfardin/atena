import type { MetadataRoute } from "next";

// Permite "Adicionar à tela inicial" no celular, com o ícone da Atena.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Atena",
    short_name: "Atena",
    description: "Atenção terapêutica domiciliar especializada",
    lang: "pt-BR",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
