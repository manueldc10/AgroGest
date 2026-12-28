/* =====================================================
   AGROGEST - SISTEMA DE GESTÃO RURAL
   Banco de dados: Supabase
   Cache local: localStorage
===================================================== */

const DB_KEY = "agrogest_dados_v1";

const SUPABASE_URL = "https://vukafzyxbumkvqzskehf.supabase.co";
const SUPABASE_KEY = "sb_publishable_hfTNq-F7HBvLvzFVgSgE9w_VaYz-pTX";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const hoje = new Date().toISOString().split("T")[0];

const nomesPaginas = {
  dashboard: "Visão geral",
  custeios: "Custeios",
  financeiro: "Financeiro",
  socios: "Sócios",
  talhoes: "Talhões",
  producao: "Produção",
  estoque: "Estoque",
  atividades: "Atividades",
  documentos: "Documentos",
  relatorios: "Relatórios"
};

const dadosIniciais = {
  custeios: [],
  financeiro: [],
  socios: [],
  contribuicoes: [],
  retiradas: [],
  talhoes: [],
  producao: [],
  estoque: [],
  atividades: [],
  documentos: [],
  boletos: []
};

let banco = carregarDados();
let paginaAtual = "dashboard";
let editando = null;
let mesCalendario = new Date().getMonth();
let anoCalendario = new Date().getFullYear();
let moduloModalAtual = null;
let usuarioAtual = null;
let usuarioCarregadoId = null;
let carregandoUsuario = false;

/* =====================================================
   ARMAZENAMENTO LOCAL
===================================================== */

function carregarDados() {
  try {
    const salvos = JSON.parse(localStorage.getItem(DB_KEY)) || {};
    return { ...dadosIniciais, ...salvos };
  } catch (erro) {
    console.error("Erro ao carregar dados:", erro);
    return { ...dadosIniciais };
  }
}

function salvarDados() {
  localStorage.setItem(DB_KEY, JSON.stringify(banco));
}

function gerarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function possuiDadosLocais() {
  return Object.values(banco).some(
    lista => Array.isArray(lista) && lista.length > 0
  );
}

/* =====================================================
   AUTENTICAÇÃO E LOGIN
===================================================== */

function mostrarLogin() {
  const login = document.getElementById("loginScreen");
  const recuperacao = document.getElementById("recoveryScreen");
  const novaSenha = document.getElementById("resetPasswordScreen");
  const aplicativo = document.getElementById("appContainer");

  if (login) login.hidden = false;
  if (recuperacao) recuperacao.hidden = true;
  if (novaSenha) novaSenha.hidden = true;
  if (aplicativo) aplicativo.hidden = true;
}

function mostrarTelaRecuperacao() {
  const login = document.getElementById("loginScreen");
  const recuperacao = document.getElementById("recoveryScreen");
  const novaSenha = document.getElementById("resetPasswordScreen");
  const aplicativo = document.getElementById("appContainer");

  if (login) login.hidden = true;
  if (recuperacao) recuperacao.hidden = false;
  if (novaSenha) novaSenha.hidden = true;
  if (aplicativo) aplicativo.hidden = true;
}

function mostrarTelaNovaSenha() {
  const login = document.getElementById("loginScreen");
  const recuperacao = document.getElementById("recoveryScreen");
  const novaSenha = document.getElementById("resetPasswordScreen");
  const aplicativo = document.getElementById("appContainer");

  if (login) login.hidden = true;
  if (recuperacao) recuperacao.hidden = true;
  if (novaSenha) novaSenha.hidden = false;
  if (aplicativo) aplicativo.hidden = true;
}

function mostrarAplicacao() {
  const login = document.getElementById("loginScreen");
  const recuperacao = document.getElementById("recoveryScreen");
  const novaSenha = document.getElementById("resetPasswordScreen");
  const aplicativo = document.getElementById("appContainer");

  if (login) login.hidden = true;
  if (recuperacao) recuperacao.hidden = true;
  if (novaSenha) novaSenha.hidden = true;
  if (aplicativo) aplicativo.hidden = false;
}

function mensagemLogin(mensagem, tipo = "error") {
  const elemento = document.getElementById("loginMessage");
  if (!elemento) return;

  elemento.textContent = mensagem;
  elemento.className = `login-message ${tipo}`;
}

function mensagemRecuperacao(mensagem, tipo = "error") {
  const elemento = document.getElementById("recoveryMessage");
  if (!elemento) return;

  elemento.textContent = mensagem;
  elemento.className = `login-message ${tipo}`;
}

function mensagemNovaSenha(mensagem, tipo = "error") {
  const elemento = document.getElementById("resetPasswordMessage");
  if (!elemento) return;

  elemento.textContent = mensagem;
  elemento.className = `login-message ${tipo}`;
}

async function enviarEmailRecuperacao(evento) {
  evento.preventDefault();

  const campoEmail = document.getElementById("recoveryEmail");
  const botao = document.getElementById("recoveryButton");
  const email = campoEmail.value.trim();

  if (!email) {
    mensagemRecuperacao("Informe o e-mail cadastrado no AgroGest.");
    return;
  }

  botao.disabled = true;
  botao.textContent = "Enviando...";
  mensagemRecuperacao("");

  try {
    const enderecoRetorno = window.location.origin + window.location.pathname;

    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, {
      redirectTo: enderecoRetorno
    });

    if (error) throw error;

    mensagemRecuperacao(
      "Se esse e-mail estiver cadastrado, você receberá um link para criar uma nova senha. Verifique também a caixa de spam.",
      "success"
    );

  } catch (erro) {
    console.error("Erro ao solicitar recuperação:", erro);
    mensagemRecuperacao("Não foi possível enviar o e-mail: " + erro.message);

  } finally {
    botao.disabled = false;
    botao.textContent = "Enviar link de recuperação";
  }
}

async function salvarNovaSenha(evento) {
  evento.preventDefault();

  const senha = document.getElementById("newPassword").value;
  const confirmacao = document.getElementById("confirmPassword").value;
  const botao = document.getElementById("resetPasswordButton");

  if (senha.length < 6) {
    mensagemNovaSenha("A senha precisa ter pelo menos 6 caracteres.");
    return;
  }

  if (senha !== confirmacao) {
    mensagemNovaSenha("As senhas não são iguais.");
    return;
  }

  botao.disabled = true;
  botao.textContent = "Salvando...";
  mensagemNovaSenha("");

  try {
    const { error } = await supabaseClient.auth.updateUser({ password: senha });
    if (error) throw error;

    const { error: erroSaida } = await supabaseClient.auth.signOut();
    if (erroSaida) throw erroSaida;

    usuarioAtual = null;
    usuarioCarregadoId = null;
    carregandoUsuario = false;
    banco = { ...dadosIniciais };

    document.getElementById("loginPassword").value = "";
    document.getElementById("newPassword").value = "";
    document.getElementById("confirmPassword").value = "";

    mostrarLogin();
    mensagemLogin("Senha alterada com sucesso! Entre com sua nova senha.", "success");

  } catch (erro) {
    console.error("Erro ao atualizar senha:", erro);
    mensagemNovaSenha("Não foi possível alterar a senha: " + erro.message);

  } finally {
    botao.disabled = false;
    botao.textContent = "Salvar nova senha";
  }
}

async function fazerLogin(evento) {
  evento.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const senha = document.getElementById("loginPassword").value;
  const botao = document.getElementById("loginButton");

  if (!email || !senha) {
    mensagemLogin("Preencha o e-mail e a senha.");
    return;
  }

  botao.disabled = true;
  botao.textContent = "Entrando...";
  mensagemLogin("");

  try {
    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: email,
      password: senha
    });

    if (error) {
      console.error("Erro de login:", error);
      mensagemLogin("Erro ao entrar: " + error.message);
      return;
    }

    if (!data.user) {
      mensagemLogin("Não foi possível identificar o usuário.");
      return;
    }

    usuarioAtual = data.user;
    await abrirSessao(data.user);

  } catch (erro) {
    console.error("Erro inesperado no login:", erro);
    mensagemLogin("Erro inesperado: " + erro.message);

  } finally {
    botao.disabled = false;
    botao.textContent = "Entrar no AgroGest";
  }
}

async function fazerLogout() {
  try {
    const { error } = await supabaseClient.auth.signOut();

    if (error) throw error;

    usuarioAtual = null;
    usuarioCarregadoId = null;
    carregandoUsuario = false;
    banco = { ...dadosIniciais };

    mostrarLogin();

  } catch (erro) {
    console.error("Erro ao sair:", erro);
    alert("Não foi possível sair da conta: " + erro.message);
  }
}

function configurarAutenticacao() {
  const formulario = document.getElementById("loginForm");
  const formularioRecuperacao = document.getElementById("recoveryForm");
  const formularioNovaSenha = document.getElementById("resetPasswordForm");
  const botaoSair = document.getElementById("logoutButton");
  const linkEsqueciSenha = document.getElementById("forgotPasswordButton");
  const voltarLogin = document.getElementById("backToLoginButton");
  const voltarLoginSenha = document.getElementById("backToLoginFromReset");

  if (formulario) formulario.addEventListener("submit", fazerLogin);

  if (formularioRecuperacao) {
    formularioRecuperacao.addEventListener("submit", enviarEmailRecuperacao);
  }

  if (formularioNovaSenha) {
    formularioNovaSenha.addEventListener("submit", salvarNovaSenha);
  }

  if (botaoSair) botaoSair.addEventListener("click", fazerLogout);

  if (linkEsqueciSenha) {
    linkEsqueciSenha.addEventListener("click", () => {
      const emailLogin = document.getElementById("loginEmail").value.trim();
      document.getElementById("recoveryEmail").value = emailLogin;
      mensagemRecuperacao("");
      mostrarTelaRecuperacao();
    });
  }

  if (voltarLogin) {
    voltarLogin.addEventListener("click", () => {
      mensagemLogin("");
      mostrarLogin();
    });
  }

  if (voltarLoginSenha) {
    voltarLoginSenha.addEventListener("click", () => {
      mensagemLogin("");
      mostrarLogin();
    });
  }

  supabaseClient.auth.onAuthStateChange((evento, sessao) => {
    if (evento === "PASSWORD_RECOVERY") {
      mostrarTelaNovaSenha();
      mensagemNovaSenha("Digite e confirme sua nova senha.", "success");
      return;
    }

    if (evento === "SIGNED_OUT") {
      usuarioAtual = null;
      usuarioCarregadoId = null;
      carregandoUsuario = false;
      banco = { ...dadosIniciais };
      mostrarLogin();
    }
  });
}

/* =====================================================
   SUPABASE - REGISTROS
===================================================== */

function listarModulos() {
  return Object.keys(dadosIniciais);
}

function converterRegistroNuvem(registro) {
  return {
    ...registro.dados,
    id: registro.id
  };
}

async function buscarRegistrosNuvem(userId) {
  const { data, error } = await supabaseClient
    .from("agrogest_registros")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) throw error;

  return data || [];
}

async function inserirRegistroNuvem(modulo, dados) {
  if (!usuarioAtual) {
    throw new Error("Nenhum usuário autenticado.");
  }

  const { data, error } = await supabaseClient
    .from("agrogest_registros")
    .insert({
      user_id: usuarioAtual.id,
      modulo,
      dados
    })
    .select()
    .single();

  if (error) throw error;

  return converterRegistroNuvem(data);
}

async function atualizarRegistroNuvem(modulo, id, dados) {
  if (!usuarioAtual) {
    throw new Error("Nenhum usuário autenticado.");
  }

  const { data, error } = await supabaseClient
    .from("agrogest_registros")
    .update({
      dados,
      updated_at: new Date().toISOString()
    })
    .eq("id", id)
    .eq("user_id", usuarioAtual.id)
    .eq("modulo", modulo)
    .select()
    .single();

  if (error) throw error;

  if (!data) {
    throw new Error("Registro não encontrado para atualização.");
  }

  return converterRegistroNuvem(data);
}

async function excluirRegistroNuvem(modulo, id) {
  if (!usuarioAtual) {
    throw new Error("Nenhum usuário autenticado.");
  }

  const { error } = await supabaseClient
    .from("agrogest_registros")
    .delete()
    .eq("id", id)
    .eq("user_id", usuarioAtual.id)
    .eq("modulo", modulo);

  if (error) throw error;
}

/* =====================================================
   MIGRAÇÃO DOS DADOS ANTIGOS
===================================================== */

async function migrarDadosLocais() {
  if (!usuarioAtual || !possuiDadosLocais()) return false;

  const confirmar = confirm(
    "Encontramos dados salvos neste computador. " +
    "Deseja enviá-los para sua conta do AgroGest na nuvem?"
  );

  if (!confirmar) return false;

  const bancoAntigo = banco;
  const novoBanco = Object.fromEntries(
    listarModulos().map(modulo => [modulo, []])
  );

  try {
    for (const modulo of listarModulos()) {
      for (const registro of bancoAntigo[modulo] || []) {
        const dados = { ...registro };
        delete dados.id;

        const salvo = await inserirRegistroNuvem(modulo, dados);
        novoBanco[modulo].push(salvo);
      }
    }

    banco = novoBanco;
    salvarDados();

    alert("Dados antigos enviados para o Supabase com sucesso!");

    return true;

  } catch (erro) {
    console.error("Erro na migração:", erro);

    alert(
      "Não foi possível migrar todos os dados.\n\n" +
      erro.message
    );

    throw erro;
  }
}

/* =====================================================
   CARREGAR DADOS DA NUVEM
===================================================== */

async function carregarDadosNuvem() {
  const registros = await buscarRegistrosNuvem(usuarioAtual.id);

  if (registros.length === 0) {
    const migrou = await migrarDadosLocais();

    if (!migrou) {
      banco = { ...dadosIniciais };
      salvarDados();
      return;
    }

    const novosRegistros = await buscarRegistrosNuvem(usuarioAtual.id);

    banco = { ...dadosIniciais };

    novosRegistros.forEach(registro => {
      if (banco[registro.modulo]) {
        banco[registro.modulo].push(
          converterRegistroNuvem(registro)
        );
      }
    });

  } else {
    banco = { ...dadosIniciais };

    registros.forEach(registro => {
      if (banco[registro.modulo]) {
        banco[registro.modulo].push(
          converterRegistroNuvem(registro)
        );
      }
    });
  }

  salvarDados();
}

async function abrirSessao(usuario) {
  if (!usuario) return;

  if (carregandoUsuario && usuarioCarregadoId === usuario.id) return;
  if (usuarioCarregadoId === usuario.id) return;

  carregandoUsuario = true;
  usuarioAtual = usuario;
  usuarioCarregadoId = usuario.id;

  try {
    mostrarAplicacao();

    await carregarDadosNuvem();

    atualizarData();
    renderizar();

  } catch (erro) {
    console.error("Erro ao carregar dados:", erro);

    usuarioCarregadoId = null;

    alert(
      "Erro ao carregar os dados do AgroGest.\n\n" +
      erro.message +
      "\n\nVerifique a tabela agrogest_registros e as permissões do Supabase."
    );

  } finally {
    carregandoUsuario = false;
  }
}

async function inicializarAplicacao() {
  atualizarData();
  configurarAutenticacao();

  mostrarLogin();

  try {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) throw error;

    if (data.session?.user) {
      await abrirSessao(data.session.user);
    }

  } catch (erro) {
    console.error("Erro ao verificar sessão:", erro);
    mensagemLogin("Erro ao conectar ao Supabase: " + erro.message);
  }
}

/* =====================================================
   FUNÇÕES GERAIS
===================================================== */

function moeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL"
  });
}

function numero(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    maximumFractionDigits: 2
  });
}

function dataBR(data) {
  if (!data) return "-";

  const partes = String(data).split("-");

  if (partes.length !== 3) return data;

  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function escapar(valor) {
  return String(valor ?? "").replace(/[&<>"']/g, caractere => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[caractere]);
}

function total(lista, campo) {
  return lista.reduce(
    (soma, item) => soma + Number(item[campo] || 0),
    0
  );
}

function encontrarNome(lista, id) {
  const item = lista.find(registro => registro.id === id);

  return item
    ? item.nome || item.titulo || item.descricao
    : "-";
}

function formatarStatus(status) {
  const mapa = {
    pendente: "Pendente",
    pago: "Pago",
    cancelado: "Cancelado",
    concluida: "Concluída",
    em_andamento: "Em andamento",
    atrasada: "Atrasada"
  };

  return mapa[status] || status || "-";
}

function classeStatus(status) {
  const mapa = {
    pendente: "status-pending",
    pago: "status-paid",
    cancelado: "status-cancelled",
    concluida: "status-completed",
    em_andamento: "status-progress",
    atrasada: "status-late"
  };

  return mapa[status] || "status-pending";
}

function statusHTML(status) {
  return `<span class="status ${classeStatus(status)}">${escapar(formatarStatus(status))}</span>`;
}

/* =====================================================
   IDENTIFICAÇÃO DE QUEM PAGOU
===================================================== */

function tipoPagador(despesa) {
  if (despesa.pagadorTipo) {
    return normalizarOpcao(despesa.pagadorTipo);
  }

  // Compatibilidade com despesas antigas vinculadas a custeios.
  if (despesa.custeioId) {
    return "custeio";
  }

  return "nao_identificado";
}

function identificarPagador(despesa) {
  if (despesa.tipo !== "despesa") {
    return "Não se aplica";
  }

  const tipo = tipoPagador(despesa);

  if (tipo === "socio") {
    if (!despesa.socioId) return "Sócio não informado";

    return "Sócio: " + encontrarNome(banco.socios, despesa.socioId);
  }

  if (tipo === "custeio") {
    if (!despesa.custeioId) return "Custeio não informado";

    return "Custeio: " + encontrarNome(banco.custeios, despesa.custeioId);
  }

  return "Não identificado";
}

function despesaDoSocio(despesa, socioId) {
  return (
    despesa.tipo === "despesa" &&
    tipoPagador(despesa) === "socio" &&
    despesa.socioId === socioId
  );
}

function despesaDoCusteio(despesa, custeioId) {
  return (
    despesa.tipo === "despesa" &&
    tipoPagador(despesa) === "custeio" &&
    despesa.custeioId === custeioId
  );
}

function despesasDiretasDoSocio(socioId) {
  return banco.financeiro.filter(item => despesaDoSocio(item, socioId));
}

function saldoAtualDoSocio(socioId) {
  const contribuicoes = banco.contribuicoes
    .filter(item => item.socioId === socioId)
    .reduce((soma, item) => soma + Number(item.valor || 0), 0);

  const retiradas = banco.retiradas
    .filter(item => item.socioId === socioId)
    .reduce((soma, item) => soma + Number(item.valor || 0), 0);

  const despesasDiretas = despesasDiretasDoSocio(socioId)
    .reduce((soma, item) => soma + Number(item.valor || 0), 0);

  return contribuicoes - retiradas - despesasDiretas;
}

function calcularJurosCusteio(custeio) {
  const principal = Number(custeio.valor || 0);
  const taxa = Number(custeio.taxa || 0);
  const carenciaAnos = Math.max(0, Number(custeio.carenciaAnos || 0));

  if (!principal || !taxa || !custeio.dataLiberacao || !custeio.vencimento) {
    return 0;
  }

  const inicio = new Date(`${custeio.dataLiberacao}T00:00:00`);
  const fim = new Date(`${custeio.vencimento}T00:00:00`);

  if (Number.isNaN(inicio.getTime()) || Number.isNaN(fim.getTime()) || fim <= inicio) {
    return 0;
  }

  const dias = (fim - inicio) / 86400000;
  const periodicidade = normalizarOpcao(custeio.periodicidade || "anual");
  let periodoComJuros = 0;

  if (periodicidade === "mensal") {
    const mesesTotais = dias / 30.436875;
    periodoComJuros = Math.max(0, mesesTotais - carenciaAnos * 12);
  } else {
    const anosTotais = dias / 365.2425;
    periodoComJuros = Math.max(0, anosTotais - carenciaAnos);
  }

  // Juros simples: o principal permanece a mesma base durante todo o período.
  return principal * (taxa / 100) * periodoComJuros;
}

function statusBoleto(boleto) {
  if (boleto.status === "pago") return statusHTML("pago");

  const vencimento = boleto.vencimento;
  if (vencimento && vencimento < hoje) return statusHTML("atrasada");

  return statusHTML("pendente");
}

/* =====================================================
   CAMPOS DOS CADASTROS
===================================================== */

const esquemas = {
  custeios: [
    ["nome", "Nome do contrato", "text", true],
    ["banco", "Banco", "text", true],
    ["safra", "Safra", "text", true],
    ["valor", "Valor contratado (R$)", "number", true],
    ["taxa", "Taxa de juros (%)", "number", true],
    ["periodicidade", "Periodicidade dos juros", "select", true, ["Mensal", "Anual"]],
    ["carenciaAnos", "Anos de carência", "number", true],
    ["dataLiberacao", "Data de liberação", "date", true],
    ["vencimento", "Data de vencimento", "date", false],
    ["saldoDevedor", "Quanto falta pagar? (R$)", "number", false],
    ["parcelas", "Quantidade de parcelas", "number", false],
    ["observacoes", "Observações", "textarea", false]
  ],

  financeiro: [
    ["descricao", "Descrição", "text", true],
    ["tipo", "Tipo de movimentação", "select", true, ["Despesa", "Receita"]],
    ["categoria", "Categoria", "select", true, ["Insumos", "Mão de obra", "Combustível", "Manutenção", "Venda de café", "Frete", "Impostos", "Outros"]],
    ["valor", "Valor (R$)", "number", true],
    ["data", "Data", "date", true],
    ["pagadorTipo", "Quem pagou?", "select", false, ["Sócio", "Custeio", "Não identificado"]],
    ["socioId", "Sócio responsável pelo pagamento", "select", false, "socios"],
    ["custeioId", "Contrato de custeio utilizado", "select", false, "custeios"],
    ["observacoes", "Observações", "textarea", false]
  ],

  socios: [
    ["nome", "Nome do sócio", "text", true],
    ["telefone", "Telefone", "text", false],
    ["email", "E-mail", "email", false],
    ["participacao", "Participação (%)", "number", false],
    ["observacoes", "Observações", "textarea", false]
  ],

  contribuicoes: [
    ["socioId", "Sócio", "select", true, "socios"],
    ["valor", "Valor da contribuição (R$)", "number", true],
    ["data", "Data da contribuição", "date", true],
    ["finalidade", "Finalidade", "select", true, ["Custeio", "Compra de insumos", "Investimento", "Manutenção", "Outros"]],
    ["forma", "Forma de pagamento", "select", false, ["Dinheiro", "PIX", "Transferência", "Outro"]],
    ["observacoes", "Observações", "textarea", false]
  ],

  retiradas: [
    ["socioId", "Sócio", "select", true, "socios"],
    ["valor", "Valor da retirada (R$)", "number", true],
    ["data", "Data da retirada", "date", true],
    ["motivo", "Motivo", "text", true],
    ["observacoes", "Observações", "textarea", false]
  ],

  talhoes: [
    ["nome", "Nome do talhão", "text", true],
    ["area", "Área (hectares)", "number", true],
    ["plantas", "Quantidade de pés de café", "number", false],
    ["variedade", "Variedade do café", "text", false],
    ["plantio", "Data do plantio", "date", false],
    ["observacoes", "Observações", "textarea", false]
  ],

  producao: [
    ["talhaoId", "Talhão", "select", true, "talhoes"],
    ["safra", "Safra", "text", true],
    ["data", "Data da colheita", "date", true],
    ["sacas", "Quantidade de sacas", "number", true],
    ["peso", "Peso total (kg)", "number", false],
    ["observacoes", "Observações", "textarea", false]
  ],

  estoque: [
    ["nome", "Nome do produto", "text", true],
    ["categoria", "Categoria", "select", true, ["Fertilizante", "Defensivo", "Ferramentas", "Combustível", "Materiais", "Outros"]],
    ["quantidade", "Quantidade disponível", "number", true],
    ["unidade", "Unidade de medida", "select", true, ["kg", "litros", "unidades", "sacas", "toneladas", "caixas"]],
    ["minimo", "Estoque mínimo", "number", false],
    ["custo", "Custo por unidade (R$)", "number", false],
    ["observacoes", "Observações", "textarea", false]
  ],

  atividades: [
    ["titulo", "Nome do serviço", "text", true],
    ["tipo", "Tipo de atividade", "select", true, ["Adubação", "Pulverização", "Poda", "Capina", "Irrigação", "Colheita", "Manutenção", "Outros"]],
    ["talhaoId", "Talhão", "select", false, "talhoes"],
    ["data", "Data prevista", "date", true],
    ["conclusao", "Data de conclusão", "date", false],
    ["prioridade", "Prioridade", "select", true, ["Alta", "Média", "Baixa"]],
    ["status", "Situação", "select", true, ["Pendente", "Em andamento", "Concluída"]],
    ["responsavel", "Responsável", "text", false],
    ["custo", "Custo previsto (R$)", "number", false],
    ["descricao", "Descrição", "textarea", false]
  ],

  documentos: [
    ["titulo", "Nome do documento", "text", true],
    ["tipo", "Tipo de documento", "select", true, ["Nota fiscal", "Recibo", "Contrato", "Boleto", "Comprovante", "Outro"]],
    ["fornecedor", "Fornecedor / Emissor", "text", false],
    ["numero", "Número do documento", "text", false],
    ["valor", "Valor (R$)", "number", false],
    ["data", "Data do documento", "date", false],
    ["arquivo", "Nome ou caminho do arquivo", "text", false],
    ["observacoes", "Observações", "textarea", false]
  ],

  boletos: [
    ["descricao", "Descrição do boleto", "text", true],
    ["fornecedor", "Fornecedor / Emissor", "text", true],
    ["numero", "Número do boleto", "text", false],
    ["valor", "Valor do boleto (R$)", "number", true],
    ["emissao", "Data de emissão", "date", false],
    ["vencimento", "Data de vencimento", "date", true],
    ["status", "Situação", "select", true, ["Pendente", "Pago"]],
    ["dataPagamento", "Data do pagamento", "date", false],
    ["socioId", "Sócio relacionado (opcional)", "select", false, "socios"],
    ["custeioId", "Custeio relacionado (opcional)", "select", false, "custeios"],
    ["observacoes", "Observações", "textarea", false]
  ]
};

/* =====================================================
   MODAL E FORMULÁRIOS
===================================================== */

function normalizarOpcao(valor) {
  return String(valor)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replaceAll(" ", "_");
}

function opcoesCampo(campo) {
  const origem = campo[4];

  if (typeof origem === "string") {
    const lista = banco[origem] || [];

    return lista.map(item => ({
      valor: item.id,
      texto: item.nome || item.titulo || item.descricao
    }));
  }

  if (Array.isArray(origem)) {
    return origem.map(item => ({
      valor: normalizarOpcao(item),
      texto: item
    }));
  }

  return [];
}

function criarCampo(campo, valor = "") {
  const [nome, titulo, tipo, obrigatorio] = campo;
  const obrig = obrigatorio ? "required" : "";
  const valorSeguro = escapar(valor);

  if (tipo === "textarea") {
    return `
      <div class="form-group full-width">
        <label for="campo_${nome}">${titulo}</label>
        <textarea id="campo_${nome}" name="${nome}" ${obrig}>${valorSeguro}</textarea>
      </div>`;
  }

  if (tipo === "select") {
    const opcoes = opcoesCampo(campo);

    return `
      <div class="form-group">
        <label for="campo_${nome}">${titulo}</label>
        <select id="campo_${nome}" name="${nome}" ${obrig}>
          <option value="">Selecione</option>
          ${opcoes.map(opcao => `
            <option value="${escapar(opcao.valor)}"
              ${String(valor) === String(opcao.valor) ? "selected" : ""}>
              ${escapar(opcao.texto)}
            </option>
          `).join("")}
        </select>
      </div>`;
  }

  return `
    <div class="form-group">
      <label for="campo_${nome}">${titulo}</label>
      <input
        id="campo_${nome}"
        name="${nome}"
        type="${tipo}"
        value="${valorSeguro}"
        ${obrig}
        ${tipo === "number" ? 'step="any" min="0"' : ""}
      >
    </div>`;
}

function abrirModal(modulo, id = null, extras = {}) {
  const modal = document.getElementById("modal");
  const campos = esquemas[modulo];

  if (!campos || !modal) return;

  moduloModalAtual = modulo;
  editando = id ? { modulo, id } : null;

  const registro = id
    ? banco[modulo].find(item => item.id === id)
    : { ...extras };

  if (!registro && id) {
    alert("Registro não encontrado.");
    return;
  }

  document.getElementById("modalTitle").textContent =
    id ? "Editar cadastro" : "Novo cadastro";

  document.getElementById("formFields").innerHTML =
    campos.map(campo => criarCampo(campo, registro?.[campo[0]] ?? "")).join("");

  modal.classList.add("active");
}

function fecharModal() {
  const modal = document.getElementById("modal");
  const formulario = document.getElementById("recordForm");

  if (modal) modal.classList.remove("active");
  if (formulario) formulario.reset();

  editando = null;
}

async function salvarFormulario(evento) {
  evento.preventDefault();

  const formulario = document.getElementById("recordForm");
  const botaoSalvar = formulario.querySelector('[type="submit"]');
  const dadosFormulario = new FormData(formulario);
  const modulo = editando?.modulo || moduloModalAtual;

  if (!modulo || !esquemas[modulo] || !usuarioAtual) {
    alert("Não foi possível identificar o usuário ou o módulo.");
    return;
  }

  const registro = {};

  for (const [chave, valor] of dadosFormulario.entries()) {
    registro[chave] = valor;
  }

  esquemas[modulo].forEach(campo => {
    if (campo[2] === "number") {
      registro[campo[0]] = Number(registro[campo[0]] || 0);
    }
  });

  // Evita guardar vínculos que não correspondem à opção escolhida.
  if (modulo === "financeiro") {
    if (registro.tipo !== "despesa") {
      registro.pagadorTipo = "";
      registro.socioId = "";
      registro.custeioId = "";
    } else {
      if (registro.pagadorTipo === "socio") {
        registro.custeioId = "";
      } else if (registro.pagadorTipo === "custeio") {
        registro.socioId = "";
      } else if (registro.pagadorTipo === "nao_identificado") {
        registro.socioId = "";
        registro.custeioId = "";
      }
    }
  }

  if (modulo === "boletos") {
    if (registro.status === "pago" && !registro.dataPagamento) {
      registro.dataPagamento = hoje;
    }
    if (registro.status !== "pago") {
      registro.dataPagamento = "";
    }
    if (registro.socioId) registro.custeioId = "";
    if (registro.custeioId) registro.socioId = "";
  }

  if (botaoSalvar) {
    botaoSalvar.disabled = true;
    botaoSalvar.textContent = "Salvando...";
  }

  try {
    if (editando) {
      const id = editando.id;
      const indice = banco[modulo].findIndex(item => item.id === id);

      if (indice === -1) {
        throw new Error("Registro não encontrado.");
      }

      const registroAtualizado = {
        ...banco[modulo][indice],
        ...registro
      };

      const dadosParaSalvar = { ...registroAtualizado };
      delete dadosParaSalvar.id;

      const salvo = await atualizarRegistroNuvem(
        modulo,
        id,
        dadosParaSalvar
      );

      banco[modulo][indice] = salvo;

    } else {
      const dadosParaSalvar = {
        ...registro,
        criadoEm: new Date().toISOString()
      };

      const salvo = await inserirRegistroNuvem(
        modulo,
        dadosParaSalvar
      );

      banco[modulo].push(salvo);
    }

    salvarDados();
    fecharModal();
    renderizar();

  } catch (erro) {
    console.error("Erro ao salvar:", erro);
    alert("Não foi possível salvar o cadastro:\n\n" + erro.message);

  } finally {
    if (botaoSalvar) {
      botaoSalvar.disabled = false;
      botaoSalvar.textContent = "Salvar";
    }
  }
}

function novoCadastro(modulo, extras = {}) {
  moduloModalAtual = modulo;
  abrirModal(modulo, null, extras);
}

function editarCadastro(modulo, id) {
  moduloModalAtual = modulo;
  abrirModal(modulo, id);
}

async function excluirCadastro(modulo, id) {
  if (!confirm("Deseja realmente excluir este registro?")) return;

  try {
    await excluirRegistroNuvem(modulo, id);

    banco[modulo] = banco[modulo].filter(item => item.id !== id);

    salvarDados();
    renderizar();

  } catch (erro) {
    console.error("Erro ao excluir:", erro);
    alert("Não foi possível excluir o registro:\n\n" + erro.message);
  }
}

async function marcarBoletoPago(id) {
  const boleto = banco.boletos.find(item => item.id === id);
  if (!boleto || boleto.status === "pago") return;

  if (!confirm(`Confirmar o pagamento do boleto "${boleto.descricao}"?`)) return;

  try {
    const dadosAtualizados = {
      ...boleto,
      status: "pago",
      dataPagamento: hoje
    };
    delete dadosAtualizados.id;

    const salvo = await atualizarRegistroNuvem("boletos", id, dadosAtualizados);
    const indice = banco.boletos.findIndex(item => item.id === id);
    if (indice !== -1) banco.boletos[indice] = salvo;

    salvarDados();
    renderizar();
  } catch (erro) {
    console.error("Erro ao atualizar boleto:", erro);
    alert("Não foi possível marcar o boleto como pago:\n\n" + erro.message);
  }
}

/* =====================================================
   COMPONENTES DE TABELA
===================================================== */

function tabela(modulo, colunas, registros = banco[modulo]) {
  if (!registros.length) {
    return `
      <div class="empty-state">
        <div class="empty-state-icon">☕</div>
        <h3>Nenhum registro encontrado</h3>
        <p>Comece adicionando seu primeiro cadastro.</p>
      </div>`;
  }

  return `
    <div class="table-container">
      <table>
        <thead>
          <tr>
            ${colunas.map(coluna => `<th>${coluna.titulo}</th>`).join("")}
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          ${registros.map(item => `
            <tr>
              ${colunas.map(coluna => `
                <td>${coluna.render
                  ? coluna.render(item)
                  : escapar(item[coluna.campo] ?? "-")}</td>
              `).join("")}
              <td>
                <div class="table-actions">
                  <button class="action-btn"
                    data-action="editar"
                    data-modulo="${modulo}"
                    data-id="${item.id}">Editar</button>
                  ${modulo === "boletos" && item.status !== "pago" ? `
                    <button class="action-btn"
                      data-action="pagar-boleto"
                      data-modulo="boletos"
                      data-id="${item.id}">Marcar como pago</button>
                  ` : ""}
                  <button class="action-btn delete"
                    data-action="excluir"
                    data-modulo="${modulo}"
                    data-id="${item.id}">Excluir</button>
                </div>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>`;
}

function cabecalhoPagina(titulo, descricao, modulo, textoBotao = "＋ Novo cadastro") {
  return `
    <div class="page-heading">
      <div>
        <h2>${titulo}</h2>
        <p>${descricao}</p>
      </div>
      ${modulo ? `
        <button class="btn btn-primary" data-action="novo" data-modulo="${modulo}">
          ${textoBotao}
        </button>` : ""}
    </div>`;
}

function painel(titulo, conteudo) {
  return `
    <div class="panel">
      <div class="panel-header"><h3>${titulo}</h3></div>
      ${conteudo}
    </div>`;
}

function cartaoIndicador(titulo, valor, descricao, icone = "☕") {
  return `
    <div class="stat-card">
      <div class="stat-icon">${icone}</div>
      <div class="stat-label">${titulo}</div>
      <div class="stat-value">${valor}</div>
      <div class="stat-description">${descricao}</div>
    </div>`;
}

/* =====================================================
   VISÃO GERAL
===================================================== */

function renderDashboard() {
  const despesas = banco.financeiro.filter(item => item.tipo === "despesa");
  const receitas = banco.financeiro.filter(item => item.tipo === "receita");

  const totalDespesas = total(despesas, "valor");
  const totalReceitas = total(receitas, "valor");
  const valorCusteios = total(banco.custeios, "valor");
  const totalContribuicoes = total(banco.contribuicoes, "valor");
  const totalRetiradas = total(banco.retiradas, "valor");

  const totalDespesasDiretasSocios = banco.socios.reduce(
    (soma, socio) => soma + total(despesasDiretasDoSocio(socio.id), "valor"), 0
  );
  const saldoSocios = totalContribuicoes - totalRetiradas - totalDespesasDiretasSocios;
  const sacas = total(banco.producao, "sacas");

  // Boletos ainda não pagos, ordenados pelo vencimento mais próximo.
  const boletosPendentes = (banco.boletos || [])
    .filter(item => item.status !== "pago")
    .sort((a, b) => String(a.vencimento || "9999-12-31").localeCompare(String(b.vencimento || "9999-12-31")));
  const valorBoletosPendentes = total(boletosPendentes, "valor");
  const quantidadeBoletosAtrasados = boletosPendentes.filter(
    item => item.vencimento && item.vencimento < hoje
  ).length;

  const proximasAtividades = banco.atividades
    .filter(item => item.status !== "concluida")
    .sort((a, b) => String(a.data).localeCompare(String(b.data)))
    .slice(0, 5);

  return `
    <div class="page-heading">
      <div>
        <h2>Bem-vindo ao AgroGest</h2>
        <p>Acompanhe os principais números da sua propriedade.</p>
      </div>
    </div>

    <div class="stats-grid">
      ${cartaoIndicador("Total em custeios", moeda(valorCusteios), `${banco.custeios.length} contrato(s)`, "▤")}
      ${cartaoIndicador("Despesas registradas", moeda(totalDespesas), "Total de despesas cadastradas", "↘")}
      ${cartaoIndicador("Receitas registradas", moeda(totalReceitas), "Total de receitas cadastradas", "↗")}
      ${cartaoIndicador("Produção registrada", `${numero(sacas)} sacas`, "Somatório das colheitas", "☕")}
      ${cartaoIndicador("Talhões cadastrados", banco.talhoes.length, "Áreas da propriedade", "♧")}
      ${cartaoIndicador("Itens no estoque", banco.estoque.length, "Produtos cadastrados", "▣")}
      ${cartaoIndicador("Contribuições dos sócios", moeda(totalContribuicoes), "Total de recursos recebidos", "♙")}
      ${cartaoIndicador("Saldo dos sócios", moeda(saldoSocios), "Contribuições menos retiradas e despesas diretas", "R$")}
    </div>

    <div class="two-columns">
      ${painel("Resumo financeiro", `
        <p class="stat-label">Receitas</p>
        <h3 class="text-green">${moeda(totalReceitas)}</h3>
        <br>
        <p class="stat-label">Despesas</p>
        <h3 class="text-red">${moeda(totalDespesas)}</h3>
        <br>
        <p class="stat-label">Resultado registrado</p>
        <h3>${moeda(totalReceitas - totalDespesas)}</h3>
      `)}

      ${painel("Próximas atividades", `
        ${proximasAtividades.length ? proximasAtividades.map(item => `
          <div style="padding:10px 0;border-bottom:1px solid #EEF0EC;">
            <strong style="font-size:12px;">${escapar(item.titulo)}</strong>
            <p class="text-muted" style="font-size:11px;margin-top:5px;">
              ${dataBR(item.data)} · ${escapar(encontrarNome(banco.talhoes, item.talhaoId))}
            </p>
            ${statusHTML(item.status)}
          </div>
        `).join("") : `
          <div class="empty-state">
            <p>Nenhuma atividade cadastrada.</p>
          </div>
        `}
      `)}
    </div>

    ${painel("Boletos pendentes", `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
        <div>
          <p class="stat-label">${boletosPendentes.length} boleto(s) em aberto · ${quantidadeBoletosAtrasados} vencido(s)</p>
          <h3>${moeda(valorBoletosPendentes)}</h3>
        </div>
        <button class="btn btn-outline" data-action="ir" data-pagina="documentos">Ver todos os boletos</button>
      </div>
      ${boletosPendentes.length ? tabela("boletos", [
        { titulo: "Descrição", campo: "descricao" },
        { titulo: "Fornecedor", campo: "fornecedor" },
        { titulo: "Valor", render: item => moeda(item.valor) },
        { titulo: "Vencimento", render: item => dataBR(item.vencimento) },
        { titulo: "Situação", render: item => statusBoleto(item) }
      ], boletosPendentes.slice(0, 5)) : `
        <div class="empty-state">
          <div class="empty-state-icon">✓</div>
          <h3>Nenhum boleto pendente</h3>
          <p>Quando você cadastrar boletos em Documentos, eles aparecerão aqui.</p>
          <button class="btn btn-primary" data-action="ir" data-pagina="documentos">Ir para Documentos</button>
        </div>
      `}
    `)}

    ${painel("Acesso rápido", `
      <div class="filters">
        <button class="btn btn-outline" data-action="ir" data-pagina="custeios">＋ Cadastrar custeio</button>
        <button class="btn btn-outline" data-action="ir" data-pagina="financeiro">＋ Lançamento financeiro</button>
        <button class="btn btn-outline" data-action="ir" data-pagina="atividades">＋ Nova atividade</button>
        <button class="btn btn-outline" data-action="ir" data-pagina="producao">＋ Registrar produção</button>
      </div>
    `)}
  `;
}

/* =====================================================
   CUSTEIOS
===================================================== */

function renderCusteios() {
  const valorContratado = total(banco.custeios, "valor");

  const despesasVinculadas = id =>
    banco.financeiro
      .filter(item => despesaDoCusteio(item, id))
      .reduce((soma, item) => soma + Number(item.valor || 0), 0);

  const utilizados = banco.custeios.reduce(
    (soma, item) => soma + despesasVinculadas(item.id), 0
  );

  return `
    ${cabecalhoPagina("Controle de custeios",
      "Gerencie contratos, bancos, juros e valores utilizados.",
      "custeios")}

    <div class="stats-grid">
      ${cartaoIndicador("Valor contratado", moeda(valorContratado), "Soma dos contratos", "▤")}
      ${cartaoIndicador("Valor utilizado", moeda(utilizados), "Despesas pagas com custeios", "↘")}
      ${cartaoIndicador("Saldo disponível", moeda(valorContratado - utilizados), "Contratado menos utilizado", "R$")}
      ${cartaoIndicador("Contratos ativos", banco.custeios.length, "Contratos cadastrados", "☕")}
    </div>

    ${painel("Contratos de custeio", tabela("custeios", [
      { titulo: "Contrato", campo: "nome" },
      { titulo: "Banco", campo: "banco" },
      { titulo: "Safra", campo: "safra" },
      { titulo: "Valor contratado", render: item => moeda(item.valor) },
      { titulo: "Utilizado", render: item => moeda(despesasVinculadas(item.id)) },
      { titulo: "Disponível", render: item => moeda(Number(item.valor) - despesasVinculadas(item.id)) },
      { titulo: "Juros", render: item => `${numero(item.taxa)}% ${escapar(item.periodicidade || "")}` },
      { titulo: "Carência", render: item => `${numero(item.carenciaAnos || 0)} ano(s)` },
      { titulo: "Juros estimados", render: item => moeda(calcularJurosCusteio(item)) },
      { titulo: "Saldo devedor", render: item => moeda(item.saldoDevedor) },
      { titulo: "Vencimento", render: item => dataBR(item.vencimento) }
    ]))}
  `;
}

/* =====================================================
   FINANCEIRO - RESUMOS E DETALHAMENTOS
===================================================== */

function renderFinanceiro() {
  const receitas = banco.financeiro.filter(item => item.tipo === "receita");
  const despesas = banco.financeiro.filter(item => item.tipo === "despesa");

  const totalReceitas = total(receitas, "valor");
  const totalDespesas = total(despesas, "valor");
  const resultado = totalReceitas - totalDespesas;

  const despesasSocios = despesas.filter(
    item => tipoPagador(item) === "socio" && item.socioId
  );

  const despesasCusteios = despesas.filter(
    item => tipoPagador(item) === "custeio" && item.custeioId
  );

  const despesasNaoIdentificadas = despesas.filter(
    item => tipoPagador(item) === "nao_identificado" ||
      (tipoPagador(item) === "socio" && !item.socioId) ||
      (tipoPagador(item) === "custeio" && !item.custeioId)
  );

  const totalSocios = total(despesasSocios, "valor");
  const totalCusteios = total(despesasCusteios, "valor");
  const totalNaoIdentificado = total(despesasNaoIdentificadas, "valor");

  const resumoSocios = banco.socios.map(socio => {
    const gastos = despesasSocios.filter(item => item.socioId === socio.id);
    const valor = total(gastos, "valor");

    const categorias = {};

    gastos.forEach(item => {
      const categoria = item.categoria || "Outros";
      categorias[categoria] = (categorias[categoria] || 0) + Number(item.valor || 0);
    });

    return { socio, gastos, valor, categorias };
  }).filter(item => item.gastos.length > 0);

  const resumoCusteios = banco.custeios.map(custeio => {
    const gastos = despesasCusteios.filter(item => item.custeioId === custeio.id);

    return {
      custeio,
      gastos,
      valor: total(gastos, "valor")
    };
  }).filter(item => item.gastos.length > 0);

  const linhasSocios = resumoSocios.length
    ? resumoSocios.map(item => `
        <div style="padding:15px 0;border-bottom:1px solid #EEF0EC;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <strong>${escapar(item.socio.nome)}</strong>
            <strong class="text-red">${moeda(item.valor)}</strong>
          </div>

          <p class="text-muted" style="font-size:11px;margin-top:5px;">
            ${item.gastos.length} despesa(s) registrada(s)
          </p>

          <div style="margin-top:10px;">
            ${Object.entries(item.categorias).map(([categoria, valor]) => `
              <div style="display:flex;justify-content:space-between;gap:10px;padding:5px 0;font-size:12px;">
                <span>${escapar(categoria)}</span>
                <strong>${moeda(valor)}</strong>
              </div>
            `).join("")}
          </div>

          <div style="margin-top:10px;">
            <button class="btn btn-outline btn-small"
              data-action="detalhar-socio"
              data-id="${item.socio.id}">
              Ver despesas deste sócio
            </button>
          </div>
        </div>
      `).join("")
    : `<p class="text-muted">Nenhuma despesa vinculada a sócios.</p>`;

  const linhasCusteios = resumoCusteios.length
    ? resumoCusteios.map(item => `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-bottom:1px solid #EEF0EC;">
          <div>
            <strong>${escapar(item.custeio.nome)}</strong>
            <p class="text-muted" style="font-size:11px;margin-top:5px;">
              ${escapar(item.custeio.banco || "Banco não informado")} · ${item.gastos.length} despesa(s)
            </p>
          </div>
          <strong class="text-red">${moeda(item.valor)}</strong>
        </div>
      `).join("")
    : `<p class="text-muted">Nenhuma despesa vinculada a custeios.</p>`;

  const detalhamentoSocios = resumoSocios.length
    ? resumoSocios.map(item => `
        ${painel("Despesas de " + escapar(item.socio.nome), tabela("financeiro", [
          { titulo: "Descrição", campo: "descricao" },
          { titulo: "Categoria", campo: "categoria" },
          { titulo: "Valor", render: registro => moeda(registro.valor) },
          { titulo: "Data", render: registro => dataBR(registro.data) }
        ], item.gastos))}
      `).join("")
    : "";

  return `
    ${cabecalhoPagina("Controle financeiro",
      "Registre receitas, despesas e acompanhe a origem dos pagamentos.",
      "financeiro")}

    <div class="stats-grid">
      ${cartaoIndicador("Receitas", moeda(totalReceitas), "Entradas registradas", "↗")}
      ${cartaoIndicador("Despesas", moeda(totalDespesas), "Todas as saídas registradas", "↘")}
      ${cartaoIndicador("Resultado", moeda(resultado), "Receitas menos despesas", "R$")}
      ${cartaoIndicador("Gastos de sócios", moeda(totalSocios), "Despesas pagas por sócios", "♙")}
      ${cartaoIndicador("Gastos de custeios", moeda(totalCusteios), "Despesas pagas com contratos", "▤")}
      ${cartaoIndicador("Sem identificação", moeda(totalNaoIdentificado), "Despesas sem origem informada", "⚠")}
    </div>

    ${painel("Movimentações financeiras", `
      <p class="text-muted" style="font-size:12px;margin-bottom:12px;">
        Todas as receitas e despesas aparecem nesta tabela. A origem do pagamento é opcional.
      </p>

      ${tabela("financeiro", [
        { titulo: "Descrição", campo: "descricao" },
        { titulo: "Tipo", render: item => item.tipo === "receita" ? "Receita" : "Despesa" },
        { titulo: "Categoria", campo: "categoria" },
        { titulo: "Valor", render: item => moeda(item.valor) },
        { titulo: "Data", render: item => dataBR(item.data) },
        { titulo: "Quem pagou?", render: item => escapar(identificarPagador(item)) }
      ])}
    `)}

    <div class="two-columns">
      ${painel("Gastos por sócio", `
        <div style="padding:12px 0;">
          <p class="stat-label">Total pago pelos sócios</p>
          <h3 class="text-red">${moeda(totalSocios)}</h3>
        </div>
        ${linhasSocios}
      `)}

      ${painel("Gastos por custeio", `
        <div style="padding:12px 0;">
          <p class="stat-label">Total utilizado dos custeios</p>
          <h3 class="text-red">${moeda(totalCusteios)}</h3>
        </div>
        ${linhasCusteios}
      `)}
    </div>

    ${painel("Despesas sem identificação", `
      <div style="padding:12px 0;">
        <p class="stat-label">Total sem origem informada</p>
        <h3 class="text-red">${moeda(totalNaoIdentificado)}</h3>
      </div>

      ${tabela("financeiro", [
        { titulo: "Descrição", campo: "descricao" },
        { titulo: "Categoria", campo: "categoria" },
        { titulo: "Valor", render: item => moeda(item.valor) },
        { titulo: "Data", render: item => dataBR(item.data) }
      ], despesasNaoIdentificadas)}
    `)}

    ${detalhamentoSocios}
  `;
}

/* =====================================================
   SÓCIOS
===================================================== */

function renderSocios() {
  const cards = banco.socios.map(socio => {
    const entradas = banco.contribuicoes
      .filter(item => item.socioId === socio.id)
      .reduce((soma, item) => soma + Number(item.valor || 0), 0);

    const saidas = banco.retiradas
      .filter(item => item.socioId === socio.id)
      .reduce((soma, item) => soma + Number(item.valor || 0), 0);

    const gastosDiretos = despesasDiretasDoSocio(socio.id);
    const totalGastosDiretos = total(gastosDiretos, "valor");
    const saldo = entradas - saidas - totalGastosDiretos;

    return `
      <div class="partner-card">
        <h3>${escapar(socio.nome)}</h3>
        <p>${escapar(socio.telefone || "Sem telefone cadastrado")}</p>
        <div class="partner-value">${moeda(saldo)}</div>
        <p>Saldo atual do sócio</p>
        <div class="partner-percentage">
          Contribuições: ${moeda(entradas)}<br>
          Retiradas: ${moeda(saidas)}<br>
          Despesas pagas diretamente: ${moeda(totalGastosDiretos)}
        </div>
        <div class="filters" style="margin-top:15px;">
          <button class="btn btn-light btn-small"
            data-action="contribuir" data-id="${socio.id}">＋ Contribuição</button>
          <button class="btn btn-light btn-small"
            data-action="retirar" data-id="${socio.id}">Retirada</button>
          <button class="btn btn-light btn-small"
            data-action="editar" data-modulo="socios" data-id="${socio.id}">Editar</button>
        </div>
      </div>`;
  }).join("");

  return `
    ${cabecalhoPagina("Sócios e parceiros",
      "Acompanhe os recursos investidos, retiradas e despesas pagas por cada sócio.",
      "socios", "＋ Cadastrar sócio")}

    <div class="page-heading">
      <div>
        <h2 class="section-title">Contribuições e retiradas</h2>
        <p>As contribuições são separadas das receitas de vendas e dos custeios bancários.</p>
      </div>
      <div class="filters">
        <button class="btn btn-outline" data-action="novo" data-modulo="contribuicoes">＋ Registrar contribuição</button>
        <button class="btn btn-outline" data-action="novo" data-modulo="retiradas">＋ Registrar retirada</button>
      </div>
    </div>

    <div class="partner-grid">
      ${cards || `<div class="empty-state"><h3>Nenhum sócio cadastrado</h3><p>Cadastre os parceiros da propriedade.</p></div>`}
    </div>

    ${painel("Histórico de contribuições", tabela("contribuicoes", [
      { titulo: "Sócio", render: item => escapar(encontrarNome(banco.socios, item.socioId)) },
      { titulo: "Valor", render: item => moeda(item.valor) },
      { titulo: "Data", render: item => dataBR(item.data) },
      { titulo: "Finalidade", campo: "finalidade" },
      { titulo: "Forma", campo: "forma" }
    ]))}

    ${painel("Histórico de retiradas", tabela("retiradas", [
      { titulo: "Sócio", render: item => escapar(encontrarNome(banco.socios, item.socioId)) },
      { titulo: "Valor", render: item => moeda(item.valor) },
      { titulo: "Data", render: item => dataBR(item.data) },
      { titulo: "Motivo", campo: "motivo" }
    ]))}
  `;
}

/* =====================================================
   TALHÕES
===================================================== */

function renderTalhoes() {
  const area = total(banco.talhoes, "area");
  const plantas = total(banco.talhoes, "plantas");

  return `
    ${cabecalhoPagina("Talhões da propriedade",
      "Organize as áreas de plantio e acompanhe suas características.",
      "talhoes")}

    <div class="stats-grid">
      ${cartaoIndicador("Talhões cadastrados", banco.talhoes.length, "Áreas registradas", "♧")}
      ${cartaoIndicador("Área total", `${numero(area)} ha`, "Soma das áreas", "▦")}
      ${cartaoIndicador("Pés de café", numero(plantas), "Plantas cadastradas", "☕")}
    </div>

    ${painel("Talhões cadastrados", tabela("talhoes", [
      { titulo: "Talhão", campo: "nome" },
      { titulo: "Área", render: item => `${numero(item.area)} ha` },
      { titulo: "Quantidade de pés", render: item => numero(item.plantas) },
      { titulo: "Variedade", campo: "variedade" },
      { titulo: "Plantio", render: item => dataBR(item.plantio) }
    ]))}
  `;
}

/* =====================================================
   PRODUÇÃO
===================================================== */

function renderProducao() {
  const sacas = total(banco.producao, "sacas");
  const peso = total(banco.producao, "peso");

  const safra = [...new Set(
    banco.producao.map(item => item.safra).filter(Boolean)
  )];

  return `
    ${cabecalhoPagina("Produção de café",
      "Registre as colheitas por talhão e por safra.",
      "producao")}

    <div class="stats-grid">
      ${cartaoIndicador("Total de sacas", numero(sacas), "Produção registrada", "☕")}
      ${cartaoIndicador("Peso total", `${numero(peso)} kg`, "Peso informado nas colheitas", "▤")}
      ${cartaoIndicador("Safras registradas", safra.length, "Safras diferentes", "▦")}
    </div>

    ${painel("Registros de produção", tabela("producao", [
      { titulo: "Talhão", render: item => escapar(encontrarNome(banco.talhoes, item.talhaoId)) },
      { titulo: "Safra", campo: "safra" },
      { titulo: "Data", render: item => dataBR(item.data) },
      { titulo: "Sacas", render: item => numero(item.sacas) },
      { titulo: "Peso", render: item => `${numero(item.peso)} kg` }
    ]))}

    ${painel("Produção por safra", `
      ${safra.length ? safra.map(nome => {
        const registros = banco.producao.filter(item => item.safra === nome);
        const quantidade = total(registros, "sacas");

        return `
          <div style="padding:12px 0;border-bottom:1px solid #EEF0EC;">
            <strong>${escapar(nome)}</strong>
            <span style="float:right;color:#356B49;font-weight:700;">${numero(quantidade)} sacas</span>
          </div>`;
      }).join("") : `<p class="text-muted">Nenhuma safra registrada.</p>`}
    `)}
  `;
}

/* =====================================================
   ESTOQUE
===================================================== */

function renderEstoque() {
  const baixo = banco.estoque.filter(item =>
    Number(item.quantidade) <= Number(item.minimo)
  );

  const valorEstoque = banco.estoque.reduce(
    (soma, item) =>
      soma + Number(item.quantidade || 0) * Number(item.custo || 0),
    0
  );

  return `
    ${cabecalhoPagina("Controle de estoque",
      "Acompanhe insumos, materiais e produtos disponíveis.",
      "estoque")}

    <div class="stats-grid">
      ${cartaoIndicador("Produtos cadastrados", banco.estoque.length, "Itens no estoque", "▣")}
      ${cartaoIndicador("Estoque baixo", baixo.length, "Itens no limite ou abaixo", "⚠")}
      ${cartaoIndicador("Valor estimado", moeda(valorEstoque), "Quantidade × custo unitário", "R$")}
    </div>

    ${painel("Produtos cadastrados", tabela("estoque", [
      { titulo: "Produto", campo: "nome" },
      { titulo: "Categoria", campo: "categoria" },
      { titulo: "Quantidade", render: item => `${numero(item.quantidade)} ${escapar(item.unidade)}` },
      { titulo: "Mínimo", render: item => `${numero(item.minimo)} ${escapar(item.unidade)}` },
      { titulo: "Custo unitário", render: item => moeda(item.custo) },
      { titulo: "Situação", render: item =>
        Number(item.quantidade) <= Number(item.minimo)
          ? '<span class="status status-late">Estoque baixo</span>'
          : '<span class="status status-paid">Normal</span>'
      }
    ]))}
  `;
}

/* =====================================================
   CALENDÁRIO
===================================================== */

function renderCalendario() {
  const primeiroDia = new Date(
    anoCalendario,
    mesCalendario,
    1
  ).getDay();

  const quantidadeDias = new Date(
    anoCalendario,
    mesCalendario + 1,
    0
  ).getDate();

  const nomesMeses = [
    "Janeiro", "Fevereiro", "Março", "Abril",
    "Maio", "Junho", "Julho", "Agosto",
    "Setembro", "Outubro", "Novembro", "Dezembro"
  ];

  let dias = "";

  for (let i = 0; i < primeiroDia; i++) {
    dias += `<div class="calendar-day other-month"></div>`;
  }

  for (let dia = 1; dia <= quantidadeDias; dia++) {
    const data =
      `${anoCalendario}-${String(mesCalendario + 1).padStart(2, "0")}-${String(dia).padStart(2, "0")}`;

    const atividades = banco.atividades.filter(
      item => item.data === data
    );

    const atual = data === hoje ? "today" : "";

    dias += `
      <div class="calendar-day ${atual}"
        data-action="dia"
        data-data="${data}">
        <strong>${dia}</strong>
        ${atividades.slice(0, 2).map(item => `
          <div class="calendar-event">${escapar(item.titulo)}</div>
        `).join("")}
        ${atividades.length > 2 ? `<small>+${atividades.length - 2}</small>` : ""}
      </div>`;
  }

  return `
    <div class="calendar">
      <div class="calendar-header">
        <h3>${nomesMeses[mesCalendario]} de ${anoCalendario}</h3>
        <div class="calendar-nav">
          <button data-action="mes-anterior">‹</button>
          <button data-action="mes-proximo">›</button>
        </div>
      </div>

      <div class="calendar-grid">
        ${["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(dia =>
          `<div class="calendar-day-name">${dia}</div>`
        ).join("")}
        ${dias}
      </div>
    </div>`;
}

/* =====================================================
   ATIVIDADES
===================================================== */

function renderAtividades() {
  return `
    ${cabecalhoPagina("Cronograma de serviços",
      "Planeje e acompanhe os trabalhos realizados na lavoura.",
      "atividades")}

    ${renderCalendario()}

    ${painel("Lista de atividades", tabela("atividades", [
      { titulo: "Serviço", campo: "titulo" },
      { titulo: "Tipo", campo: "tipo" },
      { titulo: "Talhão", render: item => escapar(encontrarNome(banco.talhoes, item.talhaoId)) },
      { titulo: "Data prevista", render: item => dataBR(item.data) },
      { titulo: "Prioridade", campo: "prioridade" },
      { titulo: "Responsável", campo: "responsavel" },
      { titulo: "Situação", render: item => statusHTML(item.status) },
      { titulo: "Custo", render: item => moeda(item.custo) }
    ]))}
  `;
}

/* =====================================================
   DOCUMENTOS
===================================================== */

function renderDocumentos() {
  const boletosPendentes = banco.boletos.filter(item => item.status !== "pago");
  const valorPendente = total(boletosPendentes, "valor");
  const boletosAtrasados = boletosPendentes.filter(item => item.vencimento && item.vencimento < hoje);

  return `
    ${cabecalhoPagina("Documentos da propriedade",
      "Organize documentos e acompanhe os boletos da propriedade.",
      null)}

    <div style="display:flex;flex-wrap:wrap;gap:10px;margin:16px 0 20px;">
      <button class="btn btn-primary" data-action="novo" data-modulo="documentos">
        ＋ Novo documento
      </button>
      <button class="btn btn-primary" data-action="novo" data-modulo="boletos">
        ＋ Cadastrar boleto
      </button>
    </div>

    <div class="stats-grid">
      ${cartaoIndicador("Documentos cadastrados", banco.documentos.length, "Registros armazenados", "▧")}
      ${cartaoIndicador("Valor dos documentos", moeda(total(banco.documentos, "valor")), "Valores informados", "R$")}
      ${cartaoIndicador("Boletos pendentes", boletosPendentes.length, "Aguardando pagamento", "▤")}
      ${cartaoIndicador("Valor em aberto", moeda(valorPendente), `${boletosAtrasados.length} boleto(s) vencido(s)`, "R$")}
    </div>

    ${painel("Controle de boletos", `
      <p class="text-muted" style="font-size:11px;margin-bottom:14px;">Registre vencimentos e atualize a situação quando realizar o pagamento.</p>
      ${tabela("boletos", [
        { titulo: "Descrição", campo: "descricao" },
        { titulo: "Fornecedor", campo: "fornecedor" },
        { titulo: "Número", campo: "numero" },
        { titulo: "Valor", render: item => moeda(item.valor) },
        { titulo: "Vencimento", render: item => dataBR(item.vencimento) },
        { titulo: "Situação", render: item => statusBoleto(item) },
        { titulo: "Pagamento", render: item => dataBR(item.dataPagamento) },
        { titulo: "Vínculo", render: item => item.custeioId ? `Custeio: ${escapar(encontrarNome(banco.custeios, item.custeioId))}` : item.socioId ? `Sócio: ${escapar(encontrarNome(banco.socios, item.socioId))}` : "-" }
      ])}
    `)}

    ${painel("Documentos cadastrados", `
      <p class="text-muted" style="font-size:11px;margin-bottom:14px;">Notas fiscais, recibos, contratos e comprovantes.</p>
      ${tabela("documentos", [
        { titulo: "Documento", campo: "titulo" },
        { titulo: "Tipo", campo: "tipo" },
        { titulo: "Fornecedor", campo: "fornecedor" },
        { titulo: "Número", campo: "numero" },
        { titulo: "Valor", render: item => moeda(item.valor) },
        { titulo: "Data", render: item => dataBR(item.data) },
        { titulo: "Arquivo", campo: "arquivo" }
      ])}
    `)}

    <p class="text-muted" style="font-size:11px;margin-top:10px;">
      O controle de boletos é separado do Financeiro. Cadastrar ou marcar um boleto como pago não cria automaticamente uma despesa, evitando lançamentos duplicados.
    </p>
  `;
}

/* =====================================================
   RELATÓRIOS
===================================================== */

function renderRelatorios() {
  const receitas = banco.financeiro.filter(item => item.tipo === "receita");
  const despesas = banco.financeiro.filter(item => item.tipo === "despesa");

  const totalReceitas = total(receitas, "valor");
  const totalDespesas = total(despesas, "valor");

  const categorias = {};

  despesas.forEach(item => {
    const categoria = item.categoria || "Outros";

    categorias[categoria] =
      (categorias[categoria] || 0) + Number(item.valor || 0);
  });

  const gastosPorSocio = banco.socios.map(socio => {
    const gastos = despesas.filter(item => despesaDoSocio(item, socio.id));

    return {
      nome: socio.nome,
      valor: total(gastos, "valor")
    };
  });

  const gastosPorCusteio = banco.custeios.map(custeio => {
    const gastos = despesas.filter(item => despesaDoCusteio(item, custeio.id));

    return {
      nome: custeio.nome,
      valor: total(gastos, "valor")
    };
  });

  return `
    ${cabecalhoPagina("Relatórios gerenciais",
      "Consulte os principais indicadores da propriedade.")}

    <div class="stats-grid">
      ${cartaoIndicador("Receitas", moeda(totalReceitas), "Total registrado", "↗")}
      ${cartaoIndicador("Despesas", moeda(totalDespesas), "Total registrado", "↘")}
      ${cartaoIndicador("Resultado", moeda(totalReceitas - totalDespesas), "Receitas menos despesas", "R$")}
      ${cartaoIndicador("Produção", `${numero(total(banco.producao, "sacas"))} sacas`, "Todas as safras", "☕")}
    </div>

    ${painel("Despesas por categoria", `
      ${Object.keys(categorias).length
        ? Object.entries(categorias).map(([categoria, valor]) => `
          <div style="padding:12px 0;border-bottom:1px solid #EEF0EC;">
            <div style="display:flex;justify-content:space-between;gap:10px;font-size:12px;">
              <strong>${escapar(categoria)}</strong>
              <span>${moeda(valor)}</span>
            </div>
            <div class="progress-container">
              <div class="progress-bar"
                style="width:${totalDespesas ? Math.min(100, valor / totalDespesas * 100) : 0}%">
              </div>
            </div>
          </div>
        `).join("")
        : `<p class="text-muted">Nenhuma despesa registrada.</p>`}
    `)}

    ${painel("Gastos por sócio", `
      ${gastosPorSocio.length
        ? gastosPorSocio.map(item => `
          <div style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #EEF0EC;">
            <strong>${escapar(item.nome)}</strong>
            <strong>${moeda(item.valor)}</strong>
          </div>
        `).join("")
        : `<p class="text-muted">Nenhum sócio cadastrado.</p>`}
    `)}

    ${painel("Gastos por custeio", `
      ${gastosPorCusteio.length
        ? gastosPorCusteio.map(item => `
          <div style="display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-bottom:1px solid #EEF0EC;">
            <strong>${escapar(item.nome)}</strong>
            <strong>${moeda(item.valor)}</strong>
          </div>
        `).join("")
        : `<p class="text-muted">Nenhum custeio cadastrado.</p>`}
    `)}

    ${painel("Resumo de custeios", `
      <p>Contratos cadastrados: <strong>${banco.custeios.length}</strong></p>
      <br>
      <p>Valor contratado: <strong>${moeda(total(banco.custeios, "valor"))}</strong></p>
      <br>
      <p>Despesas registradas: <strong>${moeda(totalDespesas)}</strong></p>
    `)}

    ${painel("Resumo de sócios", `
      <p>Sócios cadastrados: <strong>${banco.socios.length}</strong></p>
      <br>
      <p>Total de contribuições: <strong>${moeda(total(banco.contribuicoes, "valor"))}</strong></p>
      <br>
      <p>Total de retiradas: <strong>${moeda(total(banco.retiradas, "valor"))}</strong></p>
      <br>
      <p>Despesas pagas diretamente pelos sócios: <strong>${moeda(banco.socios.reduce((soma, socio) => soma + total(despesasDiretasDoSocio(socio.id), "valor"), 0))}</strong></p>
      <br>
      <p>Saldo atual dos sócios: <strong>${moeda(banco.socios.reduce((soma, socio) => soma + saldoAtualDoSocio(socio.id), 0))}</strong></p>
    `)}
  `;
}

/* =====================================================
   RENDERIZAÇÃO DAS PÁGINAS
===================================================== */

function renderizar() {
  const conteudo = document.getElementById("content");
  const titulo = document.getElementById("pageTitle");

  if (!conteudo || !titulo) return;

  titulo.textContent = nomesPaginas[paginaAtual] || "AgroGest";

  const renderizadores = {
    dashboard: renderDashboard,
    custeios: renderCusteios,
    financeiro: renderFinanceiro,
    socios: renderSocios,
    talhoes: renderTalhoes,
    producao: renderProducao,
    estoque: renderEstoque,
    atividades: renderAtividades,
    documentos: renderDocumentos,
    relatorios: renderRelatorios
  };

  conteudo.innerHTML = renderizadores[paginaAtual]
    ? renderizadores[paginaAtual]()
    : renderDashboard();

  document.querySelectorAll(".nav-item").forEach(botao => {
    botao.classList.toggle(
      "active",
      botao.dataset.page === paginaAtual
    );
  });
}

function irParaPagina(pagina) {
  if (!nomesPaginas[pagina]) return;

  paginaAtual = pagina;
  renderizar();

  const sidebar = document.getElementById("sidebar");

  if (sidebar) sidebar.classList.remove("open");
}

/* =====================================================
   EVENTOS E AÇÕES
===================================================== */

document.addEventListener("click", evento => {
  const botao = evento.target.closest("[data-action]");

  if (!botao) return;

  const acao = botao.dataset.action;
  const modulo = botao.dataset.modulo;
  const id = botao.dataset.id;

  switch (acao) {
    case "novo":
      novoCadastro(modulo);
      break;

    case "editar":
      editarCadastro(modulo, id);
      break;

    case "excluir":
      excluirCadastro(modulo, id);
      break;

    case "pagar-boleto":
      marcarBoletoPago(id);
      break;

    case "ir":
      irParaPagina(botao.dataset.pagina);
      break;

    case "contribuir":
      novoCadastro("contribuicoes", {
        socioId: id,
        data: hoje
      });
      break;

    case "retirar":
      novoCadastro("retiradas", {
        socioId: id,
        data: hoje
      });
      break;

    case "detalhar-socio":
      irParaPagina("financeiro");
      break;

    case "dia":
      novoCadastro("atividades", {
        data: botao.dataset.data,
        prioridade: "media",
        status: "pendente"
      });
      break;

    case "mes-anterior":
      mesCalendario--;

      if (mesCalendario < 0) {
        mesCalendario = 11;
        anoCalendario--;
      }

      renderizar();
      break;

    case "mes-proximo":
      mesCalendario++;

      if (mesCalendario > 11) {
        mesCalendario = 0;
        anoCalendario++;
      }

      renderizar();
      break;
  }
});

document.querySelectorAll(".nav-item").forEach(botao => {
  botao.addEventListener("click", () => {
    irParaPagina(botao.dataset.page);
  });
});

const formularioRegistro = document.getElementById("recordForm");

if (formularioRegistro) {
  formularioRegistro.addEventListener("submit", salvarFormulario);
}

const botaoFecharModal = document.getElementById("closeModal");

if (botaoFecharModal) {
  botaoFecharModal.addEventListener("click", fecharModal);
}

const botaoCancelarModal = document.getElementById("cancelModal");

if (botaoCancelarModal) {
  botaoCancelarModal.addEventListener("click", fecharModal);
}

const elementoModal = document.getElementById("modal");

if (elementoModal) {
  elementoModal.addEventListener("click", evento => {
    if (evento.target.id === "modal") fecharModal();
  });
}

const botaoMenu = document.getElementById("menuToggle");

if (botaoMenu) {
  botaoMenu.addEventListener("click", () => {
    const sidebar = document.getElementById("sidebar");

    if (sidebar) sidebar.classList.toggle("open");
  });
}

/* =====================================================
   DATA ATUAL E INICIALIZAÇÃO
===================================================== */

function atualizarData() {
  const elemento = document.getElementById("today");

  if (elemento) {
    elemento.textContent = new Date().toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });
  }
}

inicializarAplicacao();