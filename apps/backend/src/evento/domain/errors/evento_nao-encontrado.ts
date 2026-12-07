export class EventoNaoEncontradoError extends Error {
    constructor() {
        super("Evento não foi encontrado");
        this.name = "EventoNaoEncontradoErro";
    }
}