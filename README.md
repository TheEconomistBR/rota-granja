# Rota Granja

Aplicativo web responsivo para montar roteiros entre a Base Itapiranga e granjas cadastradas, calcular a distância rodoviária por trecho e retornar automaticamente ao ponto inicial.

## Recursos

- Base fixa em Itapiranga–SC.
- Seleção e reordenação das granjas.
- Distância total e por trecho.
- Links para abrir cada trecho no Google Maps.
- Roteiros frequentes salvos no dispositivo.
- PWA instalável.
- Proxy de rota pelo Cloudflare Pages Functions.

## Estrutura

- `index.html`: interface principal.
- `styles.css`: estilos e responsividade.
- `app.js`: mapa, roteiros e cálculo.
- `functions/api/route.js`: proxy seguro para o serviço OSRM.
- `manifest.webmanifest`: instalação como PWA.
- `sw.js`: cache offline da interface.
- `favicon.svg`: ícone do sistema.

## Publicar no Cloudflare Pages

1. Envie este repositório para GitHub ou GitLab.
2. No Cloudflare, abra **Workers & Pages**.
3. Selecione **Create application → Pages → Connect to Git**.
4. Escolha o repositório `rota-granja`.
5. Use estas configurações:

   - Framework preset: `None`
   - Build command: deixe vazio
   - Build output directory: `/`
   - Root directory: `/`

6. Inicie a publicação.
7. Verifique se `/api/route` responde por meio da função em `functions/api/route.js`.

O Cloudflare fornece HTTPS automaticamente, necessário para instalar a PWA e registrar o service worker.

## Desenvolvimento local

Os arquivos estáticos podem ser servidos por qualquer servidor HTTP. O cálculo completo exige um ambiente compatível com Cloudflare Pages Functions ou a execução local pelo Wrangler.

```bash
npx wrangler pages dev .
```

Não abra somente `index.html` por `file://`, pois PWA e função de rotas dependem de HTTP/HTTPS.

## Dados

Roteiros frequentes são armazenados no `localStorage` do navegador. Eles não são sincronizados entre dispositivos.

