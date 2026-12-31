-- Base H2 de démonstration uniquement
INSERT INTO agence (nom,ville,adresse,telephone) VALUES
('Tunis Centre','Tunis','Avenue de Paris','00000001'),
('Sousse Plage','Sousse','Boulevard du 14 Janvier','00000002'),
('La Marsa','La Marsa','Avenue de la République','00000003'),
('Sfax Ville','Sfax','Avenue de la Liberté','00000004');
INSERT INTO client (nom,prenom,email,telephone,num_permis,date_inscription) VALUES
('Mansour','Amel','amel@example.com','00000011',101,CURRENT_DATE-90),
('Ben Ali','Youssef','youssef@example.com','00000012',102,CURRENT_DATE-70),
('Trabelsi','Sarra','sarra@example.com','00000013',103,CURRENT_DATE-50),
('Ayari','Adam','adam@example.com','00000014',104,CURRENT_DATE-40);
INSERT INTO vehicule (marque,modele,immatriculation,categorie,tarif_journalier,statut,agence_id_agence) VALUES
('Volkswagen','Polo','201 TN 1450','CITADINE',95,'DISPONIBLE',1),
('BMW','Série 3','212 TN 4821','BERLINE',240,'DISPONIBLE',1),
('Land Rover','Defender','227 TN 1294','SUV',380,'DISPONIBLE',1),
('Renault','Trafic','218 TN 3914','UTILITAIRE',180,'DISPONIBLE',1),
('Volkswagen','Polo','214 TN 6654','CITADINE',90,'DISPONIBLE',2),
('BMW','Série 3','215 TN 1717','BERLINE',220,'DISPONIBLE',3),
('Renault','Trafic','199 TN 5240','UTILITAIRE',145,'DISPONIBLE',4),
('Volkswagen','Polo','209 TN 8041','CITADINE',90,'DISPONIBLE',1);
INSERT INTO contrat (date_signature,montant_total,valide) VALUES
(CURRENT_DATE-30,1140,true),(CURRENT_DATE-20,880,true),(CURRENT_DATE-16,720,true),
(CURRENT_DATE-15,435,true),(CURRENT_DATE-11,720,true),(CURRENT_DATE-9,720,false),(CURRENT_DATE-2,450,true);
INSERT INTO reservation (date_debut,date_fin,statut,client_id_client,vehicule_id_vehicule,contrat_id_contrat) VALUES
(CURRENT_DATE-30,CURRENT_DATE-28,'TERMINEE',1,3,1),
(CURRENT_DATE-20,CURRENT_DATE-17,'TERMINEE',2,6,2),
(CURRENT_DATE-16,CURRENT_DATE-13,'TERMINEE',1,4,3),
(CURRENT_DATE-15,CURRENT_DATE-13,'TERMINEE',4,7,4),
(CURRENT_DATE-11,CURRENT_DATE-9,'TERMINEE',3,2,5),
(CURRENT_DATE-9,CURRENT_DATE-2,'TERMINEE',1,5,6),
(CURRENT_DATE-2,CURRENT_DATE+2,'CONFIRMER',2,5,7),
(CURRENT_DATE+20,CURRENT_DATE+25,'EN_ATTENTE',4,6,NULL);
INSERT INTO paiement (montant,date_paiement,mode_paiement,contrat_id_contrat) VALUES
(1140,CURRENT_DATE-30,'CARTES',1),(880,CURRENT_DATE-20,'VIREMENT',2),(720,CURRENT_DATE-16,'CARTES',3),(435,CURRENT_DATE-15,'ESPECES',4),(720,CURRENT_DATE-11,'CARTES',5);
