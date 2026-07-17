# Simulador de Prazo da Marcenaria

Simulador responsivo para calcular o prazo máximo seguro de entrega de serviços de marcenaria.

O cálculo considera:

- retiradas quinzenais nos dias 5 e 20;
- percentual de lucro reservado;
- somente retiradas completas;
- saldo livre restante;
- primeira retirada posterior à data de início.

## Site

Depois da primeira publicação do GitHub Pages, o simulador ficará disponível em:

https://alexmetaloide.github.io/Simulador-de-prazos/

## Tecnologia

HTML, CSS e JavaScript puros. Não utiliza login, banco de dados ou servidor. A última simulação é salva somente no navegador do usuário.

## Publicação

O fluxo em `.github/workflows/pages.yml` publica automaticamente o site no GitHub Pages sempre que a branch `main` recebe uma atualização.
