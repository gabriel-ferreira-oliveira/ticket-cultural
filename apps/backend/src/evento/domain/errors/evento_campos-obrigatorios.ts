export class CamposObrigatoriosError extends Error {
    constructor() {
        super("Campos obrigatórios não preenchidos");
        this.name = "CamposObrigatoriosErro"
    }
}