/* ============================================
   PRODUCTS DATABASE - LOJÃO DO BRÁS CAMPINAS
   Default catalog (loaded if localStorage empty)
   All product names in Brazilian Portuguese
   Prices in BRL (R$)
   ============================================ */

const DEFAULT_PRODUCTS = [
    // ===== MASCULINO =====
    {
        id: 1, name: "Camiseta Masculina Básica Algodão", category: "masculino", subcategory: "camisetas",
        price: 39.90, oldPrice: 59.90, installments: "5x de R$ 7,98 sem juros",
        sizes: ["P", "M", "G", "GG", "EX"], colors: ["Preto", "Branco", "Cinza", "Azul Marinho"],
        rating: 4.8, reviews: 234, stock: 50, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600&q=80",
        bestseller: true, featured: true
    },
    {
        id: 2, name: "Calça Jeans Masculina Slim Fit", category: "masculino", subcategory: "calcas",
        price: 119.90, oldPrice: 179.90, installments: "10x de R$ 11,99 sem juros",
        sizes: ["38", "40", "42", "44", "46", "48"], colors: ["Azul Médio", "Azul Escuro", "Preto"],
        rating: 4.7, reviews: 156, stock: 35, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&q=80",
        featured: true
    },
    {
        id: 3, name: "Camisa Polo Masculina Piquet", category: "masculino", subcategory: "polos",
        price: 79.90, oldPrice: 119.90, installments: "8x de R$ 9,99 sem juros",
        sizes: ["P", "M", "G", "GG", "EX"], colors: ["Branco", "Preto", "Vinho", "Verde"],
        rating: 4.9, reviews: 312, stock: 42, badge: "MAIS VENDIDO",
        image: "https://images.unsplash.com/photo-1586790170083-2f9ceadc732d?w=600&q=80",
        bestseller: true
    },
    {
        id: 4, name: "Bermuda Tactel Masculina Esportiva", category: "masculino", subcategory: "bermudas",
        price: 49.90, oldPrice: 69.90, installments: "5x de R$ 9,98 sem juros",
        sizes: ["P", "M", "G", "GG", "EX"], colors: ["Preto", "Cinza", "Azul"],
        rating: 4.6, reviews: 89, stock: 28, badge: "NOVO",
        image: "https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=600&q=80"
    },
    {
        id: 5, name: "Moletom Masculino com Capuz", category: "masculino", subcategory: "moletons",
        price: 149.90, oldPrice: 219.90, installments: "10x de R$ 14,99 sem juros",
        sizes: ["P", "M", "G", "GG", "EX"], colors: ["Preto", "Cinza Mescla", "Vinho"],
        rating: 4.8, reviews: 187, stock: 22, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&q=80",
        bestseller: true
    },
    {
        id: 6, name: "Camisa Social Masculina Manga Longa", category: "masculino", subcategory: "camisas",
        price: 99.90, oldPrice: 159.90, installments: "8x de R$ 12,49 sem juros",
        sizes: ["P", "M", "G", "GG", "EX"], colors: ["Branco", "Azul Claro", "Listrado"],
        rating: 4.7, reviews: 142, stock: 18,
        image: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=600&q=80"
    },
    {
        id: 7, name: "Jaqueta Masculina Jeans", category: "masculino", subcategory: "jaquetas",
        price: 199.90, oldPrice: 299.90, installments: "10x de R$ 19,99 sem juros",
        sizes: ["P", "M", "G", "GG", "EX"], colors: ["Azul Médio", "Azul Escuro"],
        rating: 4.9, reviews: 76, stock: 15, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1551537482-f2075a1d41f2?w=600&q=80"
    },
    {
        id: 8, name: "Conjunto Masculino Camiseta + Bermuda", category: "masculino", subcategory: "conjuntos",
        price: 89.90, oldPrice: 139.90, installments: "8x de R$ 11,24 sem juros",
        sizes: ["P", "M", "G", "GG", "EX"], colors: ["Preto", "Cinza", "Azul Marinho"],
        rating: 4.7, reviews: 98, stock: 25, badge: "COMBO",
        image: "https://images.unsplash.com/photo-1490578474895-699cd4e2cf59?w=600&q=80"
    },
    {
        id: 30, name: "Regata Masculina Fitness", category: "masculino", subcategory: "camisetas",
        price: 35.90, oldPrice: 49.90, installments: "3x de R$ 11,97 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Preto", "Branco", "Cinza"],
        rating: 4.5, reviews: 67, stock: 40,
        image: "https://images.unsplash.com/photo-1622445275576-721325763afe?w=600&q=80"
    },
    {
        id: 31, name: "Calça Jogger Masculina Moletom", category: "masculino", subcategory: "calcas",
        price: 89.90, oldPrice: 129.90, installments: "8x de R$ 11,24 sem juros",
        sizes: ["P", "M", "G", "GG", "EX"], colors: ["Preto", "Cinza", "Azul Marinho"],
        rating: 4.8, reviews: 145, stock: 32, badge: "NOVO",
        image: "https://images.unsplash.com/photo-1552902865-b72c031ac5ea?w=600&q=80"
    },
    {
        id: 32, name: "Cueca Boxer Masculina Kit 3 Unidades", category: "masculino", subcategory: "intimas",
        price: 49.90, oldPrice: 79.90, installments: "5x de R$ 9,98 sem juros",
        sizes: ["P", "M", "G", "GG", "EX"], colors: ["Sortido", "Preto", "Cinza"],
        rating: 4.7, reviews: 213, stock: 60, badge: "KIT",
        image: "https://images.unsplash.com/photo-1610337673044-720471f83677?w=600&q=80"
    },

    // ===== FEMININO =====
    {
        id: 9, name: "Vestido Feminino Midi Estampado", category: "feminino", subcategory: "vestidos",
        price: 129.90, oldPrice: 189.90, installments: "10x de R$ 12,99 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Floral Rosa", "Floral Azul", "Preto"],
        rating: 4.9, reviews: 421, stock: 18, badge: "MAIS VENDIDO",
        image: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600&q=80",
        bestseller: true, featured: true
    },
    {
        id: 10, name: "Blusa Feminina Cropped Manga Longa", category: "feminino", subcategory: "blusas",
        price: 49.90, oldPrice: 79.90, installments: "5x de R$ 9,98 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Branco", "Preto", "Bege", "Verde"],
        rating: 4.8, reviews: 287, stock: 45, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1564257577-2d3d2d8f25c3?w=600&q=80",
        featured: true
    },
    {
        id: 11, name: "Calça Jeans Feminina Cintura Alta", category: "feminino", subcategory: "calcas",
        price: 139.90, oldPrice: 199.90, installments: "10x de R$ 13,99 sem juros",
        sizes: ["36", "38", "40", "42", "44", "46"], colors: ["Azul Claro", "Azul Médio", "Preto"],
        rating: 4.9, reviews: 534, stock: 30, badge: "MAIS VENDIDO",
        image: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=600&q=80",
        bestseller: true, featured: true
    },
    {
        id: 12, name: "Saia Feminina Plissada Midi", category: "feminino", subcategory: "saias",
        price: 79.90, oldPrice: 119.90, installments: "8x de R$ 9,99 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Preto", "Bege", "Vinho"],
        rating: 4.7, reviews: 167, stock: 22,
        image: "https://images.unsplash.com/photo-1577900232427-18219b9166a0?w=600&q=80"
    },
    {
        id: 13, name: "Body Feminino Manga Longa", category: "feminino", subcategory: "bodys",
        price: 59.90, oldPrice: 89.90, installments: "6x de R$ 9,98 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Preto", "Branco", "Vermelho"],
        rating: 4.8, reviews: 198, stock: 35, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1496747611176-843222e1e57c?w=600&q=80"
    },
    {
        id: 14, name: "Conjunto Feminino Cropped + Calça", category: "feminino", subcategory: "conjuntos",
        price: 119.90, oldPrice: 179.90, installments: "10x de R$ 11,99 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Bege", "Preto", "Verde Oliva"],
        rating: 4.9, reviews: 245, stock: 20, badge: "COMBO",
        image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&q=80",
        bestseller: true
    },
    {
        id: 15, name: "Macacão Feminino Pantacourt", category: "feminino", subcategory: "macacoes",
        price: 159.90, oldPrice: 229.90, installments: "10x de R$ 15,99 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Preto", "Off White", "Verde"],
        rating: 4.8, reviews: 134, stock: 16, badge: "NOVO",
        image: "https://images.unsplash.com/photo-1485968579580-b6d095142e6e?w=600&q=80"
    },
    {
        id: 16, name: "Short Saia Feminino Jeans", category: "feminino", subcategory: "shorts",
        price: 69.90, oldPrice: 99.90, installments: "6x de R$ 11,65 sem juros",
        sizes: ["36", "38", "40", "42", "44"], colors: ["Azul Claro", "Azul Médio"],
        rating: 4.6, reviews: 112, stock: 28,
        image: "https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=600&q=80"
    },
    {
        id: 17, name: "Vestido Feminino Curto Festa", category: "feminino", subcategory: "vestidos",
        price: 179.90, oldPrice: 259.90, installments: "10x de R$ 17,99 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Vermelho", "Preto", "Vinho"],
        rating: 4.9, reviews: 298, stock: 14, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1539008835657-9e8e9680c956?w=600&q=80"
    },
    {
        id: 33, name: "Blusa Feminina Tricot", category: "feminino", subcategory: "blusas",
        price: 89.90, oldPrice: 129.90, installments: "8x de R$ 11,24 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Bege", "Branco", "Vinho"],
        rating: 4.7, reviews: 156, stock: 26,
        image: "https://images.unsplash.com/photo-1525507119028-ed4c629a60a3?w=600&q=80"
    },
    {
        id: 34, name: "Calça Legging Feminina Fitness", category: "feminino", subcategory: "calcas",
        price: 79.90, oldPrice: 119.90, installments: "8x de R$ 9,99 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Preto", "Cinza", "Azul"],
        rating: 4.8, reviews: 367, stock: 50, badge: "MAIS VENDIDO",
        image: "https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=600&q=80",
        bestseller: true
    },
    {
        id: 35, name: "Saia Jeans Feminina", category: "feminino", subcategory: "saias",
        price: 89.90, oldPrice: 129.90, installments: "8x de R$ 11,24 sem juros",
        sizes: ["36", "38", "40", "42", "44"], colors: ["Azul Claro", "Azul Escuro"],
        rating: 4.6, reviews: 87, stock: 22, badge: "NOVO",
        image: "https://images.unsplash.com/photo-1583496661160-fb5886a13d44?w=600&q=80"
    },
    {
        id: 36, name: "Camisola Feminina Manga Curta", category: "feminino", subcategory: "pijamas",
        price: 59.90, oldPrice: 89.90, installments: "6x de R$ 9,98 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Rosa", "Azul", "Branco"],
        rating: 4.8, reviews: 123, stock: 30,
        image: "https://images.unsplash.com/photo-1573612664822-d7d347da7b80?w=600&q=80"
    },

    // ===== INFANTIL =====
    {
        id: 18, name: "Conjunto Infantil Menino Camiseta + Bermuda", category: "infantil", subcategory: "menino",
        price: 49.90, oldPrice: 79.90, installments: "5x de R$ 9,98 sem juros",
        sizes: ["2", "4", "6", "8", "10", "12"], colors: ["Azul", "Verde", "Cinza"],
        rating: 4.9, reviews: 187, stock: 40, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1622290291468-a28f7a7dc6a8?w=600&q=80",
        bestseller: true, featured: true
    },
    {
        id: 19, name: "Vestido Infantil Menina Florido", category: "infantil", subcategory: "menina",
        price: 69.90, oldPrice: 99.90, installments: "6x de R$ 11,65 sem juros",
        sizes: ["2", "4", "6", "8", "10"], colors: ["Rosa", "Lilás", "Amarelo"],
        rating: 4.8, reviews: 234, stock: 32, badge: "MAIS VENDIDO",
        image: "https://images.unsplash.com/photo-1518831959646-742c3a14ebf7?w=600&q=80",
        featured: true
    },
    {
        id: 20, name: "Body Bebê Manga Longa Algodão", category: "infantil", subcategory: "bebe",
        price: 29.90, oldPrice: 49.90, installments: "3x de R$ 9,97 sem juros",
        sizes: ["RN", "P", "M", "G"], colors: ["Branco", "Rosa", "Azul Bebê"],
        rating: 4.9, reviews: 412, stock: 65, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1522771930-78848d9293e8?w=600&q=80",
        bestseller: true
    },
    {
        id: 21, name: "Pijama Infantil Estampado", category: "infantil", subcategory: "pijamas",
        price: 39.90, oldPrice: 59.90, installments: "4x de R$ 9,98 sem juros",
        sizes: ["2", "4", "6", "8", "10", "12"], colors: ["Dinossauro", "Unicórnio", "Carrinhos"],
        rating: 4.8, reviews: 156, stock: 35,
        image: "https://images.unsplash.com/photo-1503944583220-79d8926ad5e2?w=600&q=80"
    },
    {
        id: 22, name: "Calça Jeans Infantil", category: "infantil", subcategory: "calcas",
        price: 59.90, oldPrice: 89.90, installments: "6x de R$ 9,98 sem juros",
        sizes: ["4", "6", "8", "10", "12", "14"], colors: ["Azul Médio", "Azul Escuro"],
        rating: 4.7, reviews: 98, stock: 28,
        image: "https://images.unsplash.com/photo-1519278409-1f56fdda7fe5?w=600&q=80"
    },
    {
        id: 23, name: "Camiseta Infantil Estampa Personagem", category: "infantil", subcategory: "menino",
        price: 34.90, oldPrice: 49.90, installments: "3x de R$ 11,63 sem juros",
        sizes: ["2", "4", "6", "8", "10", "12"], colors: ["Branco", "Azul", "Cinza"],
        rating: 4.6, reviews: 167, stock: 50,
        image: "https://images.unsplash.com/photo-1596870230751-ebdfce98ec42?w=600&q=80"
    },
    {
        id: 37, name: "Macacão Bebê Plush", category: "infantil", subcategory: "bebe",
        price: 79.90, oldPrice: 119.90, installments: "8x de R$ 9,99 sem juros",
        sizes: ["RN", "P", "M", "G"], colors: ["Rosa", "Azul", "Bege"],
        rating: 4.9, reviews: 287, stock: 24, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=600&q=80"
    },
    {
        id: 38, name: "Conjunto Infantil Menina Saia + Blusa", category: "infantil", subcategory: "menina",
        price: 79.90, oldPrice: 109.90, installments: "8x de R$ 9,99 sem juros",
        sizes: ["2", "4", "6", "8", "10"], colors: ["Rosa", "Lilás"],
        rating: 4.7, reviews: 145, stock: 18,
        image: "https://images.unsplash.com/photo-1519457431-44ccd64a579b?w=600&q=80"
    },
    {
        id: 39, name: "Tênis Infantil Casual", category: "infantil", subcategory: "calcados",
        price: 89.90, oldPrice: 139.90, installments: "8x de R$ 11,24 sem juros",
        sizes: ["22", "24", "26", "28", "30", "32"], colors: ["Branco", "Rosa", "Azul"],
        rating: 4.8, reviews: 198, stock: 22, badge: "NOVO",
        image: "https://images.unsplash.com/photo-1514989940723-e8e51635b782?w=600&q=80"
    },

    // ===== PLUS SIZE =====
    {
        id: 24, name: "Vestido Plus Size Estampado", category: "plus-size", subcategory: "feminino",
        price: 159.90, oldPrice: 229.90, installments: "10x de R$ 15,99 sem juros",
        sizes: ["G2", "G3", "G4", "G5", "G6"], colors: ["Floral", "Preto", "Vinho"],
        rating: 4.9, reviews: 345, stock: 16, badge: "MAIS VENDIDO",
        image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600&q=80",
        bestseller: true, featured: true
    },
    {
        id: 25, name: "Camiseta Plus Size Masculina", category: "plus-size", subcategory: "masculino",
        price: 59.90, oldPrice: 89.90, installments: "6x de R$ 9,98 sem juros",
        sizes: ["G2", "G3", "G4", "G5", "G6"], colors: ["Preto", "Branco", "Cinza", "Azul"],
        rating: 4.8, reviews: 198, stock: 35, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1581655353564-df123a1eb820?w=600&q=80",
        bestseller: true
    },
    {
        id: 26, name: "Calça Plus Size Feminina Cintura Alta", category: "plus-size", subcategory: "feminino",
        price: 169.90, oldPrice: 239.90, installments: "10x de R$ 16,99 sem juros",
        sizes: ["G2", "G3", "G4", "G5", "G6"], colors: ["Preto", "Azul Marinho", "Bege"],
        rating: 4.8, reviews: 234, stock: 20, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=600&q=80",
        featured: true
    },
    {
        id: 27, name: "Blusa Plus Size Manga 3/4", category: "plus-size", subcategory: "feminino",
        price: 89.90, oldPrice: 129.90, installments: "8x de R$ 11,24 sem juros",
        sizes: ["G2", "G3", "G4", "G5", "G6"], colors: ["Preto", "Vermelho", "Azul"],
        rating: 4.7, reviews: 156, stock: 24,
        image: "https://images.unsplash.com/photo-1485518882345-15568b007407?w=600&q=80"
    },
    {
        id: 28, name: "Camisa Polo Plus Size Masculina", category: "plus-size", subcategory: "masculino",
        price: 99.90, oldPrice: 149.90, installments: "8x de R$ 12,49 sem juros",
        sizes: ["G2", "G3", "G4", "G5", "G6"], colors: ["Branco", "Preto", "Vinho", "Verde"],
        rating: 4.8, reviews: 124, stock: 18, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=600&q=80"
    },
    {
        id: 29, name: "Macacão Plus Size Pantacourt", category: "plus-size", subcategory: "feminino",
        price: 199.90, oldPrice: 289.90, installments: "10x de R$ 19,99 sem juros",
        sizes: ["G2", "G3", "G4", "G5", "G6"], colors: ["Preto", "Verde Oliva", "Vinho"],
        rating: 4.9, reviews: 178, stock: 12, badge: "NOVO",
        image: "https://images.unsplash.com/photo-1554412933-514a83d2f3c8?w=600&q=80"
    },
    {
        id: 40, name: "Vestido Plus Size Festa", category: "plus-size", subcategory: "feminino",
        price: 219.90, oldPrice: 319.90, installments: "10x de R$ 21,99 sem juros",
        sizes: ["G2", "G3", "G4", "G5", "G6"], colors: ["Vermelho", "Preto", "Vinho"],
        rating: 4.9, reviews: 167, stock: 10, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1566174053879-31528523f8ae?w=600&q=80"
    },
    {
        id: 41, name: "Bermuda Plus Size Masculina", category: "plus-size", subcategory: "masculino",
        price: 69.90, oldPrice: 99.90, installments: "6x de R$ 11,65 sem juros",
        sizes: ["G2", "G3", "G4", "G5", "G6"], colors: ["Preto", "Cinza", "Azul"],
        rating: 4.7, reviews: 98, stock: 22,
        image: "https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=600&q=80"
    },

    // ===== ACESSÓRIOS =====
    {
        id: 42, name: "Bolsa Feminina Tiracolo", category: "acessorios", subcategory: "bolsas",
        price: 89.90, oldPrice: 129.90, installments: "8x de R$ 11,24 sem juros",
        sizes: ["Único"], colors: ["Preto", "Marrom", "Branco", "Bege"],
        rating: 4.8, reviews: 234, stock: 28, badge: "MAIS VENDIDO",
        image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=600&q=80",
        bestseller: true
    },
    {
        id: 43, name: "Cinto Masculino Couro Sintético", category: "acessorios", subcategory: "cintos",
        price: 39.90, oldPrice: 59.90, installments: "3x de R$ 13,30 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Preto", "Marrom"],
        rating: 4.7, reviews: 156, stock: 45,
        image: "https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=600&q=80"
    },
    {
        id: 44, name: "Boné Aba Curva Trucker", category: "acessorios", subcategory: "bones",
        price: 49.90, oldPrice: 79.90, installments: "5x de R$ 9,98 sem juros",
        sizes: ["Único"], colors: ["Preto", "Branco", "Cinza", "Vermelho"],
        rating: 4.8, reviews: 287, stock: 50, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?w=600&q=80"
    },
    {
        id: 45, name: "Mochila Casual Unissex", category: "acessorios", subcategory: "bolsas",
        price: 119.90, oldPrice: 169.90, installments: "10x de R$ 11,99 sem juros",
        sizes: ["Único"], colors: ["Preto", "Cinza", "Azul Marinho"],
        rating: 4.9, reviews: 198, stock: 18, badge: "NOVO",
        image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=80"
    },

    // ===== CALÇADOS =====
    {
        id: 46, name: "Tênis Casual Masculino", category: "calcados", subcategory: "masculino",
        price: 169.90, oldPrice: 249.90, installments: "10x de R$ 16,99 sem juros",
        sizes: ["38", "39", "40", "41", "42", "43", "44"], colors: ["Branco", "Preto", "Cinza"],
        rating: 4.9, reviews: 412, stock: 32, badge: "MAIS VENDIDO",
        image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80",
        bestseller: true, featured: true
    },
    {
        id: 47, name: "Sandália Feminina Rasteira", category: "calcados", subcategory: "feminino",
        price: 69.90, oldPrice: 99.90, installments: "6x de R$ 11,65 sem juros",
        sizes: ["34", "35", "36", "37", "38", "39"], colors: ["Preto", "Bege", "Marrom"],
        rating: 4.7, reviews: 156, stock: 28, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1603487742131-4160ec999306?w=600&q=80"
    },
    {
        id: 48, name: "Tênis Feminino Esportivo", category: "calcados", subcategory: "feminino",
        price: 199.90, oldPrice: 289.90, installments: "10x de R$ 19,99 sem juros",
        sizes: ["34", "35", "36", "37", "38"], colors: ["Branco", "Rosa", "Preto"],
        rating: 4.8, reviews: 234, stock: 22, badge: "NOVO",
        image: "https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=600&q=80"
    },
    {
        id: 49, name: "Chinelo Masculino Slide", category: "calcados", subcategory: "masculino",
        price: 49.90, oldPrice: 79.90, installments: "5x de R$ 9,98 sem juros",
        sizes: ["38", "39", "40", "41", "42", "43"], colors: ["Preto", "Branco", "Azul"],
        rating: 4.6, reviews: 189, stock: 45,
        image: "https://images.unsplash.com/photo-1603487742131-4160ec999306?w=600&q=80"
    },
    {
        id: 50, name: "Sapato Social Masculino", category: "calcados", subcategory: "masculino",
        price: 199.90, oldPrice: 299.90, installments: "10x de R$ 19,99 sem juros",
        sizes: ["38", "39", "40", "41", "42", "43"], colors: ["Preto", "Marrom"],
        rating: 4.8, reviews: 87, stock: 14,
        image: "https://images.unsplash.com/photo-1614253429340-98120bd6d753?w=600&q=80"
    },

    // ===== LINGERIE =====
    {
        id: 51, name: "Sutiã Feminino Sem Bojo", category: "lingerie", subcategory: "sutias",
        price: 49.90, oldPrice: 79.90, installments: "5x de R$ 9,98 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Preto", "Branco", "Bege", "Rosa"],
        rating: 4.8, reviews: 287, stock: 50, badge: "OFERTA",
        image: "https://images.unsplash.com/photo-1610440042657-612c34d95e9f?w=600&q=80",
        bestseller: true
    },
    {
        id: 52, name: "Calcinha Kit 3 Unidades", category: "lingerie", subcategory: "calcinhas",
        price: 39.90, oldPrice: 59.90, installments: "4x de R$ 9,98 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Sortido", "Preto", "Branco"],
        rating: 4.9, reviews: 412, stock: 65, badge: "KIT",
        image: "https://images.unsplash.com/photo-1582142839970-2b9e04b60f65?w=600&q=80",
        bestseller: true
    },
    {
        id: 53, name: "Conjunto Lingerie Renda", category: "lingerie", subcategory: "conjuntos",
        price: 89.90, oldPrice: 139.90, installments: "8x de R$ 11,24 sem juros",
        sizes: ["P", "M", "G"], colors: ["Preto", "Vermelho", "Vinho"],
        rating: 4.8, reviews: 156, stock: 22, badge: "NOVO",
        image: "https://images.unsplash.com/photo-1582142839970-2b9e04b60f65?w=600&q=80"
    },
    {
        id: 54, name: "Pijama Feminino Curto", category: "lingerie", subcategory: "pijamas",
        price: 69.90, oldPrice: 99.90, installments: "6x de R$ 11,65 sem juros",
        sizes: ["P", "M", "G", "GG"], colors: ["Rosa", "Azul", "Lilás"],
        rating: 4.7, reviews: 198, stock: 30,
        image: "https://images.unsplash.com/photo-1573612664822-d7d347da7b80?w=600&q=80"
    }
];

// ===== Storage-aware product loading =====
function getAllProducts() {
    const stored = localStorage.getItem('lojao_products');
    if (stored) {
        try {
            return JSON.parse(stored);
        } catch {
            return DEFAULT_PRODUCTS;
        }
    }
    return DEFAULT_PRODUCTS;
}

// Reactive accessor — always returns latest from storage
Object.defineProperty(window, 'PRODUCTS', {
    get: () => getAllProducts()
});

function saveAllProducts(products) {
    localStorage.setItem('lojao_products', JSON.stringify(products));
}

function getProductById(id) {
    return getAllProducts().find(p => p.id === parseInt(id));
}

function getProductsByCategory(category) {
    return getAllProducts().filter(p => p.category === category);
}

function getFeaturedProducts() {
    return getAllProducts().filter(p => p.featured);
}

function getBestsellers() {
    return getAllProducts().filter(p => p.bestseller);
}

function formatBRL(value) {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function calculateDiscount(price, oldPrice) {
    return Math.round(((oldPrice - price) / oldPrice) * 100);
}

function getNextProductId() {
    const products = getAllProducts();
    return products.length === 0 ? 1 : Math.max(...products.map(p => p.id)) + 1;
}
