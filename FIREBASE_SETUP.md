# Ativar o acesso pessoal com Google

Esta alteração não publica regras nem modifica dados. Os caminhos em /studio_g são preservados.

1. Exporte um backup do Realtime Database pelo console antes da mudança. Preserve também qualquer dado local ainda não sincronizado no iPhone.
2. Em Firebase Authentication > Sign-in method, habilite Google e escolha o e-mail de suporte.
3. Em Authentication > Settings > Authorized domains, inclua o domínio real do aplicativo.
4. Teste esta versão em um endereço HTTPS autorizado. Entre com a conta pessoal escolhida. A tela mostrará o UID sem carregar os dados do estúdio.
5. Confira em Authentication > Users o e-mail e UID dessa conta. Não autorize uma conta apenas porque ela foi a primeira a entrar.
6. Pelo console do Realtime Database, crie somente /studio_g_access/UID_DA_CONTA com o valor booleano true. Não substitua a raiz.
7. Teste database.rules.json no Emulator/Rules Playground: visitante negado; Google não autorizado negado; autorizado lê/grava as quatro coleções; raiz e outros caminhos negados; cliente não pode se autorizar.
8. Após aprovação, publique estas regras no banco studiog-74fe9-default-rtdb. Elas bloqueiam clientes antigos sem login. Não use regras temporárias públicas.
9. Publique o aplicativo e teste no iPhone: entrada, recarga com sessão mantida, gravação, saída e conta não autorizada. O fluxo usa popup; se bloqueado, permita a janela no Safari.

Não foi realizado teste em iPhone real nem no Emulator nesta preparação.

A sessão fica no navegador quando o armazenamento está disponível. Safari e Tela de Início podem ter sessões separadas; teste no modo usado. Limpar dados do site pode exigir novo login; a mesma conta mantém o UID.

Dados locais antigos não são usados como substitutos de uma leitura negada. A saída limpa o cache legado; preserve dados não sincronizados antes da mudança. Falha de leitura bloqueia edição; falha de escrita exige recarregar. Uma gravação sem confirmação pode ter chegado ao servidor: confira antes de repetir.

As regras incluem autorização e validação booleana de presença. Validação completa dos demais registros e gravação por registro são melhorias separadas. As gravações atuais ainda substituem coleções.

Para revogar acesso, remova /studio_g_access/UID_DA_CONTA pelo console. A conta pessoal não precisa de acesso administrativo ao projeto.
