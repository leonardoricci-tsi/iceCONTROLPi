# IceControl

Aplicacao web para gestao de estoque e pedidos do IceControl, desenvolvida com Angular e orientada a comunicacao com uma API REST. O projeto contempla fluxos de autenticacao, cadastro de clientes e produtos, gerenciamento de categorias e acompanhamento de vendas/pedidos.

## Tecnologias e versoes

- Angular 20.3.x (framework principal)
- Angular CLI 20.3.6 (ferramentas de build e scaffolding)
- TypeScript 5.9.2
- RxJS 7.8.x para programacao reativa
- Karma 6.4 e Jasmine 5.9 para testes unitarios
- Node.js >= 18.19 (LTS recomendado) e NPM >= 10

## Estrutura principal

- `src/main.ts` e `src/app/app.ts`: bootstrap do Angular standalone.
- `src/app/component/`: componentes de interface (login, registro, produtos, pedidos, clientes, vendas, categorias e sidebar).
- `src/app/core/`: camada de servicos, modelos tipados e `ApiService` que centraliza requisicoes HTTP.
- `src/environments/`: configuracoes de ambiente com `apiBaseUrl` para apontar a URL da API.
- `public/` e `styles.css`: recursos estaticos e estilos globais.

## Funcionalidades em destaque

- Login e registro de usuarios (`/login`, `/register`).
- Catalogo de produtos com cadastro e formulario de novos itens (`/produtos`, `/produtos/novo`).
- Categorias, clientes e vendas acessiveis pelos respectivos componentes.
- Processo de pedidos com carrinho e acompanhamento de status (`/pedido`, `/pedido/carrinho`).
- Servicos reusaveis para integracao com endpoints REST (`ProductService`, `OrderService`, `CategoryService`, etc.).

## Configuracao de ambiente

Atualize a URL base da API conforme o backend disponivel:

```
src/environments/environment.ts
export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:3000/api',
} as const;
```

Para builds produtivos, crie um arquivo `environment.prod.ts` sobrescrevendo `apiBaseUrl` e execute `ng build --configuration production`.

## Instalacao

1. Instale as dependencias:
   ```bash
   npm install
   ```
2. Inicie o servidor de desenvolvimento:
   ```bash
   npm start
   ```
3. Acesse `http://localhost:4200/`. Qualquer alteracao no codigo recarrega automaticamente o navegador.

## Scripts NPM disponiveis

- `npm start`: executa `ng serve` com recarga automatica.
- `npm run build`: gera o bundle de producao em `dist/`.
- `npm run watch`: recompila continuamente para o modo desenvolvimento.
- `npm test`: executa os testes unitarios com Karma + Jasmine.

Use `ng generate component nome-do-componente` para criar novos componentes seguindo o padrao do Angular CLI.

## Boas praticas e dicas

- Utilize os servicos em `src/app/core/services` para centralizar integracoes com a API.
- Aproveite a tipagem forte de `src/app/core/models.ts` para manutencao da base de dados.
- Configure variaveis de ambiente e secrets do backend atravess de `environment*.ts` para separar os contextos de desenvolvimento e producao.
- Antes de publicar, execute `npm run build` e valide a pasta `dist/` em um servidor estatico similar ao ambiente final.
