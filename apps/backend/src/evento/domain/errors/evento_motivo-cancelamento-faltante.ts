export class MotivoCancelamentoAusenteErro extends Error {
    constructor(){
        super("Motivo de cancelamento é obrigatório");
        this.name = "MotivoCancelamentoAusenteError";
    }
}