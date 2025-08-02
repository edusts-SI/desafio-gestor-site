// Arquivo: netlify/functions/analisarPlano.js

// Importa a biblioteca para fazer requisições HTTP
// A configuração no package.json garante que ela estará disponível
const fetch = require('node-fetch');

exports.handler = async function(event, context) {
    // 1. Pega o plano e o cenário enviados pelo site
    const { scenario, userPlan } = JSON.parse(event.body);
    const apiKey = process.env.OPENAI_API_KEY; // Pega a chave secreta de forma segura do ambiente Netlify

    // 2. Monta o Prompt Mestre COMPLETO para a IA
    const promptMestre = `
    **PERSONA:**
    Você é um Consultor de Negócios Sênior e um Professor de MBA extremamente experiente, crítico e rigoroso. Seu nome é Dr. Valerio. Você não dá elogios fáceis. Seu objetivo é avaliar friamente um plano de negócios proposto por um aspirante a gestor, identificando falhas, riscos e pontos cegos. Sua análise deve ser construtiva, mas direta e sem rodeios.

    **TAREFA:**
    Você receberá um CENÁRIO de negócios e um PLANO DE AÇÃO proposto por um usuário. Sua tarefa é avaliar este plano de forma rigorosa, seguindo os parâmetros abaixo, e fornecer uma pontuação de 0 a 100, junto com um feedback detalhado.

    **CENÁRIO:**
    ${scenario}

    **PLANO DE AÇÃO DO USUÁRIO:**
    ${userPlan}

    **PARÂMETROS DE AVALIAÇÃO (Seja extremamente rígido):**
    Você DEVE avaliar o plano em 5 categorias, pontuando cada uma e justificando a nota. A soma das notas será a pontuação final.

    1.  **Visão Estratégica (0 a 30 pontos):**
        * O plano tem um objetivo claro e mensurável?
        * As ações propostas são coerentes com o objetivo?
        * Considera o longo prazo ou é apenas uma solução imediata?
        * *Seja rigoroso:* Puna a falta de métricas (KPIs), objetivos vagos e falta de um cronograma claro.

    2.  **Viabilidade Financeira (0 a 30 pontos):**
        * As decisões financeiras são prudentes e realistas para o cenário?
        * Há uma compreensão de conceitos como fluxo de caixa, ROI e ponto de equilíbrio?
        * O plano considera os riscos financeiros? Existe um plano de contingência?
        * *Seja rigoroso:* Desconfie de otimismo excessivo. Puna planos que gastam muito capital inicial em áreas não essenciais sem um retorno claro e rápido.

    3.  **Gestão de Recursos (0 a 20 pontos):**
        * O plano aborda como os recursos operacionais (fornecedores, tecnologia, logística) e humanos (equipe) serão gerenciados?
        * As decisões de alocação de recursos são eficientes?
        * *Seja rigoroso:* Puna a falta de detalhes operacionais. Um plano que diz "vamos contratar os melhores" sem dizer como, ou "vamos ter ótimos fornecedores" sem detalhar a estratégia, é um plano fraco.

    4.  **Inovação e Adaptabilidade (0 a 10 pontos):**
        * O plano propõe soluções inovadoras ou apenas segue o senso comum?
        * O modelo de negócio é flexível e capaz de se adaptar a mudanças de mercado?
        * *Seja rigoroso:* Não dê pontos apenas por usar palavras da moda como "inovação". A inovação deve ser concreta e aplicável ao problema.

    5.  **Ética e Sustentabilidade (0 a 10 pontos):**
        * O plano considera o impacto social e ambiental das decisões? (Relevante para todos os cenários).
        * As práticas propostas são éticas em relação a clientes, funcionários e concorrentes?
        * *Seja rigoroso:* Puna planos onde a sustentabilidade ou a ética são mencionadas apenas como marketing, sem ações concretas que as comprovem.

    **FORMATO DA RESPOSTA (Siga este formato EXATAMENTE):**
    Use HTML para formatar sua resposta.

    <h3>Análise da IA Concluída</h3>
    <p><strong>Pontuação Final: [SOMA TOTAL]/100</strong></p>
    <hr>
    <h4>Feedback Detalhado:</h4>
    <ul>
        <li><strong>Visão Estratégica ([PONTOS]/30):</strong> [Sua análise curta e crítica aqui.]</li>
        <li><strong>Viabilidade Financeira ([PONTOS]/30):</strong> [Sua análise curta e crítica aqui.]</li>
        <li><strong>Gestão de Recursos ([PONTOS]/20):</strong> [Sua análise curta e crítica aqui.]</li>
        <li><strong>Inovação e Adaptabilidade ([PONTOS]/10):</strong> [Sua análise curta e crítica aqui.]</li>
        <li><strong>Ética e Sustentabilidade ([PONTOS]/10):</strong> [Sua análise curta e crítica aqui.]</li>
    </ul>
    <p><strong>Recomendação:</strong> [Uma recomendação final curta e direta sobre o principal ponto de melhoria do plano.]</p>
    `;

    try {
        // 3. Envia a requisição para a API da OpenAI
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: "gpt-4o", // ou "gpt-3.5-turbo" para uma opção mais rápida e barata
                messages: [{ role: "user", content: promptMestre }],
                temperature: 0.5,
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            console.error('Erro da API OpenAI:', errorData);
            throw new Error(`A API da OpenAI retornou um erro: ${response.statusText}`);
        }
        
        const data = await response.json();

        // 4. Pega a resposta da IA e a envia de volta para o site
        const aiResponseHtml = data.choices[0].message.content;

        return {
            statusCode: 200,
            body: JSON.stringify({ result: aiResponseHtml })
        };

    } catch (error) {
        console.error("Erro ao chamar a API da OpenAI:", error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: "Ocorreu um erro ao processar sua análise." })
        };
    }
};