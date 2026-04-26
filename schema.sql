CREATE TABLE IF NOT EXISTS Postes (
    codeposte SERIAL PRIMARY KEY,
    libelle VARCHAR(100) NOT NULL,
    indice NUMERIC(5,2)
);

CREATE TABLE IF NOT EXISTS Personnel (
    idpers SERIAL PRIMARY KEY,
    nompers VARCHAR(100) NOT NULL,
    prenompers VARCHAR(100) NOT NULL,
    adrpers VARCHAR(200),
    villepers VARCHAR(100),
    telpers VARCHAR(20),
    d_embauche DATE,
    login VARCHAR(50) UNIQUE NOT NULL,
    motp VARCHAR(255) NOT NULL,
    codeposte INT REFERENCES Postes(codeposte)
);

CREATE TABLE IF NOT EXISTS Clients (
    noclt SERIAL PRIMARY KEY,
    nomclt VARCHAR(100) NOT NULL,
    prenomclt VARCHAR(100),
    adrclt VARCHAR(200),
    villeclt VARCHAR(100),
    code_postal VARCHAR(10),
    telclt VARCHAR(20),
    adrmail VARCHAR(150)
);

CREATE TABLE IF NOT EXISTS Articles (
    refart SERIAL PRIMARY KEY,
    designation VARCHAR(200) NOT NULL,
    prixa NUMERIC(10,2),
    prixv NUMERIC(10,2),
    codetva NUMERIC(5,2),
    categorie VARCHAR(100),
    qtestk INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS Commandes (
    nocde SERIAL PRIMARY KEY,
    noclt INT REFERENCES Clients(noclt),
    datecde DATE NOT NULL DEFAULT CURRENT_DATE,
    etatcde VARCHAR(50) DEFAULT 'En attente'
);

CREATE TABLE IF NOT EXISTS LigCdes (
    nocde INT REFERENCES Commandes(nocde),
    refart INT REFERENCES Articles(refart),
    qtecde INT NOT NULL,
    PRIMARY KEY (nocde, refart)
);

CREATE TABLE IF NOT EXISTS LivraisonCom (
    nocde INT PRIMARY KEY REFERENCES Commandes(nocde),
    dateliv DATE,
    livreur INT REFERENCES Personnel(idpers),
    modepay VARCHAR(50),
    etatliv VARCHAR(50) DEFAULT 'En attente',
    remarque TEXT
);

CREATE TABLE IF NOT EXISTS Messages (
    id SERIAL PRIMARY KEY,
    sender_id INT REFERENCES Personnel(idpers),
    receiver_id INT REFERENCES Personnel(idpers),
    nocde INT REFERENCES Commandes(nocde),
    contenu TEXT NOT NULL,
    type VARCHAR(20) DEFAULT 'info',
    lu BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO Postes (libelle, indice) VALUES ('Contrôleur', 1.5), ('Livreur', 1.0) ON CONFLICT DO NOTHING;
