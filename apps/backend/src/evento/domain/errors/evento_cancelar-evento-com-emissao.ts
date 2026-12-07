export class ExclusaoEventoComEmissaoError extends Error {
    constructor() {
        super("Evento possui ingressos emitidos");
        this.name = "ExclusaoEventoComEmissaoErro";
    }
}