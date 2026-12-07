export class DataFimAnteriorIgualInicioError extends Error {
    constructor() {
        super("Data de fim inválida | Conflito data início");
        this.name = "DataFimAntEqDataInicioErro";
    }
}