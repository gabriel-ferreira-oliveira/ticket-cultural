import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Evento } from "../entities/evento.entity";
import { Repository } from "typeorm";
import { EventoPort } from "../application/ports/evento.port";
import { EventoFilters } from "../utils/evento.filter.util";
import { EventoInput } from "../utils/evento.input.util";
import { UpdateEventoInput } from "../utils/evento.input.util";
import { transfer } from "../utils/evento.transfer.util";

@Injectable()
export class EventoRepository implements EventoPort {
    constructor(
        @InjectRepository(Evento)
        private readonly repositorio: Repository<Evento>
    ) {}

    async criar(eventoInput: EventoInput) {
        const evento = await transfer(eventoInput);
        return await this.repositorio.save(evento);
    }

    async editar(id: string, eventoInput: UpdateEventoInput) {
        const existente = await this.repositorio.findOneBy({ id, version: eventoInput.version });
        if(!existente) {
            return null;
        }
        const atualizado = await this.repositorio.save({
            ...existente,
            ...eventoInput,
        });
        return atualizado;
    }

    async buscar(id: string) {
        const evento = await this.repositorio.findOneBy({id: id});
        return evento;
    }

    async listar(filters: EventoFilters) {
        const eventos = await this.repositorio.find(
            {
                where: {
                    ...filters
                }
            }
        );
        return eventos as Evento[];
    }

    async deletar(id: string, version: number) {
        const evento = await this.repositorio.findOneBy({id: id});
        if(!evento) {
            return null;
        }
        if(evento.version !== version) {
            return null;
        }
        const eventoUpdated = await this.repositorio.save({
            id: id,
            deletedAt: new Date()
        })
        return eventoUpdated !== null ? true : false;
    }

}