export class DataConflitanteErro extends Error {
    constructor(data: Date) {
        super(`Já existe um evento previsto para a data ${data}`);
        this.name = 'DataConflitanteEventoError';
    }
}