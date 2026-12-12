#![cfg(test)]
use super::*;
use soroban_sdk::{Env, String};

#[test]
fn test_registrar_y_verificar_recibo() {
    let env = Env::default();
    let contract_id = env.register(ReciboDonacionContract, ());
    let client = ReciboDonacionContractClient::new(&env, &contract_id);

    let recibo_id = String::from_str(&env, "DON-2026-001");
    let categoria = String::from_str(&env, "Utiles Escolares");
    let hash_prueba = BytesN::from_array(&env, &[7u8; 32]);

    let creado = client.registrar_recibo(&recibo_id, &hash_prueba, &categoria);
    assert_eq!(creado.huella_sha256, hash_prueba);

    let verificado = client.verificar_recibo(&recibo_id).unwrap();
    assert_eq!(verificado.huella_sha256, hash_prueba);
    assert_eq!(verificado.categoria, categoria);
}