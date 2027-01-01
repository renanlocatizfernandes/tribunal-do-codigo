# Tribunal do Código

Você entrega o projeto. A IA faz o julgamento, com promotor, advogado de defesa e juiz. No fim sai uma sentença com os defeitos reais e uma imagem para postar.

![Exemplo de sentença](exemplos/sentenca.png)

*O projeto do exemplo é inventado.*

## Usar

Precisa do [Claude Code](https://code.claude.com/docs). O julgamento usa a sua própria conta. O [Node](https://nodejs.org) é necessário só para a imagem.

```bash
claude plugin marketplace add renanlocatizfernandes/tribunal-do-codigo
claude plugin install tribunal-do-codigo@renan-tribunal
```

Abra o Claude Code na pasta do projeto e digite:

```
/tribunal-do-codigo:tribunal
```

## As regras da corte

- Sem prova, sem acusação: toda acusação aponta o arquivo e a linha.
- Projeto bom é absolvido.
- A piada é com o código, nunca com a pessoa.
- O tribunal só lê. Ele não muda nada sem você pedir.
- Senha encontrada não aparece na sentença nem na imagem.

A IA também erra. Trate a sentença como uma segunda opinião, não como garantia.

## Seu código vai para onde?

Este projeto não tem servidor e não recebe nada. Os arquivos lidos passam pelo Claude, do mesmo jeito que em qualquer uso do Claude Code. A imagem é montada no seu computador.

## Mexer no projeto

```bash
node --test testes/*.test.mjs
claude plugin validate .
node skills/tribunal/scripts/sentenca.mjs exemplos/sentenca.json /tmp/sentenca.html
```

Feito por [Renan Locatiz Fernandes](https://github.com/renanlocatizfernandes), com ajuda de IA.

Licença [MIT](LICENSE): pode usar, copiar e mudar.

**In English:** a Claude Code plugin that puts your code on trial, in Portuguese, and turns the verdict into a shareable image.
