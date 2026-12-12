#![no_std]
use soroban_sdk::{contract, contractimpl, contracttype, BytesN, Env, String};

#[contracttype]
#[derive(Clone)]
pub struct RegistroRecibo {
    pub huella_sha256: BytesN<32>,
    pub timestamp: u64,
    pub categoria: String,
}

#[contracttype]
pub enum DataKey {
    Recibo(String),
}

#[contract]
pub struct ReciboDonacionContract;

#[contractimpl]
impl ReciboDonacionContract {
    /// Ancla la huella SHA-256 de una donación en especie en el ledger de Stellar
    pub fn registrar_recibo(
        env: Env,
        recibo_id: String,
        huella_sha256: BytesN<32>,
        categoria: String,
    ) -> RegistroRecibo {
        let key = DataKey::Recibo(recibo_id);

        // Evita sobrescribir un recibo ya anclado previamente
        if env.storage().persistent().has(&key) {
            panic!("El recibo ya fue registrado en la blockchain");
        }

        let registro = RegistroRecibo {
            huella_sha256,
            timestamp: env.ledger().timestamp(),
            categoria,
        };

        env.storage().persistent().set(&key, &registro);
        registro
    }

    /// Consulta un recibo por su ID para verificar su hash desde el QR
    pub fn verificar_recibo(env: Env, recibo_id: String) -> Option<RegistroRecibo> {
        let key = DataKey::Recibo(recibo_id);
        env.storage().persistent().get(&key)
    }
}

#[cfg(test)]
mod test;