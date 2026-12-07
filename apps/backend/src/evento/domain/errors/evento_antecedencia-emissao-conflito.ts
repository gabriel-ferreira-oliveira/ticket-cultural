export class AntecedenciaEmissaoConflito extends Error {
    constructor(antecedencia: number) {
        super(`Tempo de ${antecedencia}h é conflitante com janela de tempo atual do início`);
        this.name = "AntecedenciaEmissaoJanelaInvalidaErro";
    }
}