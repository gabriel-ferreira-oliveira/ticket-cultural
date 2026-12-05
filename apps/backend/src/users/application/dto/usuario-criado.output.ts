import { PerfilCodigo } from "../../../perfis/domain/perfil-codigo";


export interface UsuarioCriadoOutput {
    id: number,
    nomeCompleto: string,
    email: string,
    telefone: string,
    perfil: PerfilCodigo,
    ativo: boolean
}