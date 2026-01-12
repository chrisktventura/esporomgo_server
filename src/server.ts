import express, { Request, Response } from 'express';
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

const app = express();
const connectionString = process.env.DATABASE_URL!;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

app.use(express.json());

// Debug log
app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

// Health check
app.get('/health', async (_req, res) => {
  await prisma.$connect();
  res.json({ status: 'ok' });
});

// GET /pessoas - lista todas
app.get('/pessoas', async (_req, res) => {
  const pessoas = await prisma.pessoa.findMany({
    include: { animais: true }
  });
  res.json(pessoas);
});

// POST /pessoas - cria nova
app.post('/pessoas', async (req: Request, res: Response) => {
  try {
    const { nome } = req.body;
    
    if (!nome) {
      return res.status(400).json({ error: 'Nome obrigatório' });
    }
    
    const pessoa = await prisma.pessoa.create({
      data: { nome }
    });
    
    res.status(201).json(pessoa);
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});
// GET /pessoas/:id
app.get('/pessoas/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const pessoa = await prisma.pessoa.findUnique({
      where: { id: parseInt(id) },
      include: { animais: true }
    });
    if (!pessoa) return res.status(404).json({ error: 'Pessoa não encontrada' });
    res.json(pessoa);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar pessoa' });
  }
});

// DELETE /pessoas/:id
app.delete('/pessoas/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.pessoa.delete({ where: { id: parseInt(id) } });
    res.json({ message: 'Pessoa deletada' });
  } catch (error) {
    res.status(500).json({ error: 'Erro ao deletar' });
  }
});

// POST /pessoas/:id/animais
app.post('/pessoas/:id/animais', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { nome, tipo } = req.body;
    
    const animal = await prisma.animais.create({
      data: {
        nome,
        tipo,
        pessoaId: parseInt(id)
      }
    });
    res.status(201).json(animal);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao criar animal' });
  }
});



const port = 3000;
app.listen(port, () => {
  console.log(`Server: http://localhost:${port}`);
});
export default app;