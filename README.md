# Rota Granja

Aplicativo web responsivo para montar roteiros entre a Base Itapiranga e granjas cadastradas, calcular a distância rodoviária por trecho e retornar automaticamente ao ponto inicial.

## Recursos

- Base fixa em Itapiranga–SC.
- Seleção e reordenação das granjas.
- Distância total e por trecho.
- Links para abrir cada trecho no Google Maps.
- Roteiros frequentes salvos no dispositivo.
- PWA instalável.
- Proxy de rota por uma Vercel Function.

## Estrutura

- `index.html`: interface principal.
- `styles.css`: estilos e responsividade.
- `app.js`: mapa, roteiros e cálculo.
- `api/route.js`: proxy seguro para o serviço OSRM na Vercel.
- `manifest.webmanifest`: instalação como PWA.
- `sw.js`: cache offline da interface.
- `favicon.svg`: ícone do sistema.

## Publicar na Vercel

1. Envie este repositório para GitHub ou GitLab.
2. Na Vercel, selecione **Add New → Project**.
3. Importe o repositório do GitHub.
4. Escolha o repositório `rota-granja`.
5. Use estas configurações:

   - Framework preset: `Other`
   - Build command: deixe vazio
   - Output directory: deixe vazio
   - Root directory: `./`

6. Inicie a publicação.
7. Verifique em **Deployments → Functions** se `/api/route` foi criada.

A Vercel fornece HTTPS automaticamente, necessário para instalar a PWA e registrar o service worker.

## Desenvolvimento local

Os arquivos estáticos podem ser servidos por qualquer servidor HTTP. O cálculo completo exige a Vercel Function ou execução local pela Vercel CLI.

```bash
npx vercel dev
```

Não abra somente `index.html` por `file://`, pois PWA e função de rotas dependem de HTTP/HTTPS.

## Dados

Roteiros frequentes são armazenados no `localStorage` do navegador. Eles não são sincronizados entre dispositivos.
