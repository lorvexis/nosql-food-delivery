# Astana food delivery

Islam Kulanbayev · BDA-2503 · Advanced Databases (NoSQL) · Assignment 3

The design stores menus in restaurants and bills in orders. A kitchen can change prices without rewriting past receipts. All sample data is fictional.

## Run the three workload queries

Start MongoDB locally. From the directory containing this README, run the following command.

```
mongosh --quiet --file verify.js
```

Each run creates a fresh local database with a unique suffix and prints its name. It loads data/samples/ using Extended JSON so placedAt becomes a BSON date. It validates references and totals, reads the live receipt and menu, attempts the same pickup twice and restores the ready state. Expect a 5,650 KZT receipt, 2,450 KZT current lagman price, one successful update and zero matches on replay. The database remains available for inspection. Secondary indexes are planning proposals for the Endterm.

## Diagrams

The conceptual diagram reads left to right and top to bottom. Each pair gives the allowed count at each end.

![Conceptual entities](docs/a3/ERD.png)

In the collection diagram, links run from orders to their targets. N includes zero. The SKU link is scoped by restaurantId. Brackets show bounded arrays.

![MongoDB collections](docs/a3/CRD.png)


## Reproduce the tracker experiment

Use the database name printed above in place of DATABASE in this command.

```
mongosh --quiet mongodb://localhost:27017/DATABASE --file tracker.js
```

This read-only experiment compares 12 full receipts with one receipt and 11 status reads. Expected projected BSON totals for the ready sample are 2,556 and 642 bytes, respectively. The 74.9% reduction concerns payload size only.
